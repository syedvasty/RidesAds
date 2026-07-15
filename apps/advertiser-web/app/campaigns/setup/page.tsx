"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { advertiserNavigation } from "../../../lib/navigation";

type Campaign = {
  id: string;
  name: string;
  status: string;
  creatives: Array<{
    creative: {
      id: string;
      name: string;
      format: string;
      approvalStatus: string;
    };
  }>;
  targetingRules: Array<{
    id: string;
    type: string;
    config: Record<string, string>;
  }>;
};
type Geofence = {
  id: string;
  name: string;
  kind: string;
  city?: string;
  state?: string;
};
async function api(path: string, init?: RequestInit) {
  const response = await fetch(`/api/advertiser/${path}`, init);
  if (response.status === 401) throw new Error("AUTHENTICATION_REQUIRED");
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? "Operation failed");
  return payload;
}
const creativeSchema = z.object({
  name: z.string().min(2).max(140),
  format: z.enum(["QR_OFFER", "STATIC_IMAGE", "SHORT_VIDEO"]),
  destinationUrl: z
    .string()
    .url("Enter a complete HTTPS URL")
    .refine(
      (value) => value.startsWith("https://"),
      "Use an HTTPS destination",
    ),
});
type CreativeValues = z.infer<typeof creativeSchema>;

export default function CampaignSetupPage() {
  const router = useRouter();
  const client = useQueryClient();
  const [campaignId, setCampaignId] = useState("");
  const [geofenceId, setGeofenceId] = useState("");
  const [notice, setNotice] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const campaigns = useQuery<Campaign[]>({
    queryKey: ["campaigns"],
    queryFn: () => api("campaigns"),
  });
  const geofences = useQuery<Geofence[]>({
    queryKey: ["geofences"],
    queryFn: () => api("geofences"),
  });
  useEffect(() => {
    if (
      [campaigns.error, geofences.error].some(
        (error) => error?.message === "AUTHENTICATION_REQUIRED",
      )
    )
      router.replace("/login");
  }, [campaigns.error, geofences.error, router]);
  useEffect(() => {
    if (!campaignId && campaigns.data?.length)
      setCampaignId(
        campaigns.data.find((item) => item.status === "DRAFT")?.id ??
          campaigns.data[0].id,
      );
  }, [campaignId, campaigns.data]);
  const selected = useMemo(
    () => campaigns.data?.find((item) => item.id === campaignId),
    [campaignId, campaigns.data],
  );
  const creativeForm = useForm<CreativeValues>({
    resolver: zodResolver(creativeSchema),
    defaultValues: { name: "", format: "QR_OFFER", destinationUrl: "https://" },
  });
  const creativeFormat = creativeForm.watch("format");
  const addCreative = useMutation({
    mutationFn: async (values: CreativeValues) => {
      if (!campaignId) throw new Error("Select a campaign");
      if (values.format !== "QR_OFFER" && !mediaFile) throw new Error("Choose a media file");
      const metadata = mediaFile ? await inspectMedia(mediaFile, values.format) : {};
      const created = await api("creatives", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...values, ...(mediaFile ? { mimeType: mediaFile.type, sizeBytes: mediaFile.size, ...metadata } : {}) }),
      });
      if (created.upload && mediaFile) { const upload = await fetch(created.upload.url, { method: "PUT", headers: created.upload.headers, body: mediaFile }); if (!upload.ok) throw new Error(`Private media upload failed (${upload.status})`); }
      if (created.upload) await api(`creatives/${created.creative.id}/upload-complete`, { method: "POST" });
      await api(`campaigns/${campaignId}/creatives`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ creativeId: created.creative.id }),
      });
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["campaigns"] });
      creativeForm.reset({
        name: "",
        format: "QR_OFFER",
        destinationUrl: "https://",
      });
      setMediaFile(null);
      setNotice("Creative created and attached.");
    },
  });
  const addTargeting = useMutation({
    mutationFn: async () => {
      if (!campaignId || !geofenceId)
        throw new Error("Select a campaign and geofence");
      await api(`campaigns/${campaignId}/targeting`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "GEOFENCE", config: { geofenceId } }),
      });
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["campaigns"] });
      setNotice("Geofence targeting added.");
    },
  });
  const submit = useMutation({
    mutationFn: () => api(`campaigns/${campaignId}/submit`, { method: "POST" }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["campaigns"] });
      client.invalidateQueries({ queryKey: ["advertiser-dashboard"] });
      setNotice("Campaign submitted for administrator review.");
    },
  });
  if (campaigns.isPending || geofences.isPending)
    return <Status text="Loading campaign setup…" />;
  if (campaigns.isError || geofences.isError)
    return (
      <Status
        text="Campaign setup data is unavailable."
        action={
          <button
            onClick={() => {
              campaigns.refetch();
              geofences.refetch();
            }}
          >
            Try again
          </button>
        }
      />
    );
  return (
    <main className="app-shell">
      <aside>
        <div className="brand">
          <span>DA</span> RidesAds
        </div>
        <nav aria-label="Advertiser navigation">
          {advertiserNavigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={
                item.href === "/campaigns/setup" ? "active" : undefined
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <section>
        <header>
          <div>
            <p className="eyebrow">DELIVERY SETUP</p>
            <h1>Creative and targeting</h1>
            <p>
              Attach approved-format content and choose where the campaign may
              run.
            </p>
          </div>
        </header>
        {notice && (
          <div className="success-message" role="status">
            {notice}
          </div>
        )}
        <article className="panel setup-selector">
          <label htmlFor="campaign">Campaign</label>
          <select
            id="campaign"
            value={campaignId}
            onChange={(event) => {
              setCampaignId(event.target.value);
              setNotice("");
            }}
          >
            {campaigns.data?.map((campaign) => (
              <option key={campaign.id} value={campaign.id}>
                {campaign.name} · {campaign.status}
              </option>
            ))}
          </select>
          {!campaigns.data?.length && (
            <div className="empty">
              <h3>Create a campaign draft first</h3>
              <Link href="/campaigns">Go to campaigns</Link>
            </div>
          )}
        </article>
        {selected && (
          <>
            <div className="readiness">
              <article>
                <strong>{selected.creatives.length}</strong>
                <span>Creative attachments</span>
              </article>
              <article>
                <strong>{selected.targetingRules.length}</strong>
                <span>Targeting rules</span>
              </article>
              <article>
                <strong>{selected.status}</strong>
                <span>Campaign status</span>
              </article>
            </div>
            <div className="setup-grid">
              <article className="panel form-panel">
                <h2>Add creative</h2>
                <p>Images and short videos upload directly to private signed storage and remain pending moderation until administrator review.</p>
                <form
                  onSubmit={creativeForm.handleSubmit((values) =>
                    addCreative.mutate(values),
                  )}
                >
                  <label htmlFor="creativeName">Creative name</label>
                  <input id="creativeName" {...creativeForm.register("name")} />
                  {creativeForm.formState.errors.name && (
                    <p className="field-error">
                      {creativeForm.formState.errors.name.message}
                    </p>
                  )}
                  <label htmlFor="format">Format</label>
                  <select id="format" {...creativeForm.register("format")}>
                    <option value="QR_OFFER">QR offer</option>
                    <option value="STATIC_IMAGE">Static image</option>
                    <option value="SHORT_VIDEO">Short video</option>
                  </select>
                  {creativeFormat !== "QR_OFFER" && <><label htmlFor="mediaFile">Media file</label><input id="mediaFile" type="file" accept={creativeFormat === "STATIC_IMAGE" ? "image/jpeg,image/png,image/webp" : "video/mp4"} onChange={event => setMediaFile(event.target.files?.[0] ?? null)}/><small>{creativeFormat === "STATIC_IMAGE" ? "JPEG, PNG, or WebP · up to 10 MB · minimum 1024×600" : "MP4 · up to 50 MB · maximum 30 seconds"}</small></>}
                  <label htmlFor="destinationUrl">HTTPS destination</label>
                  <input
                    id="destinationUrl"
                    type="url"
                    {...creativeForm.register("destinationUrl")}
                  />
                  {creativeForm.formState.errors.destinationUrl && (
                    <p className="field-error">
                      {creativeForm.formState.errors.destinationUrl.message}
                    </p>
                  )}
                  {addCreative.isError && (
                    <div className="form-error" role="alert">
                      {addCreative.error.message}
                    </div>
                  )}
                  <button
                    disabled={
                      addCreative.isPending || selected.status !== "DRAFT"
                    }
                  >
                    {addCreative.isPending ? "Attaching…" : "Create and attach"}
                  </button>
                </form>
              </article>
              <article className="panel form-panel">
                <h2>Add geofence</h2>
                <p>Choose an operations-managed delivery zone.</p>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    addTargeting.mutate();
                  }}
                >
                  <label htmlFor="geofence">Delivery zone</label>
                  <select
                    id="geofence"
                    value={geofenceId}
                    onChange={(event) => setGeofenceId(event.target.value)}
                  >
                    <option value="">Select a geofence</option>
                    {geofences.data?.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.name} · {zone.city ?? zone.kind}
                      </option>
                    ))}
                  </select>
                  {addTargeting.isError && (
                    <div className="form-error" role="alert">
                      {addTargeting.error.message}
                    </div>
                  )}
                  <button
                    disabled={
                      addTargeting.isPending || selected.status !== "DRAFT"
                    }
                  >
                    {addTargeting.isPending ? "Adding…" : "Add targeting"}
                  </button>
                </form>
                <div className="submit-panel">
                  <h3>Submission readiness</h3>
                  <p>
                    {selected.creatives.length && selected.targetingRules.length
                      ? "Creative and targeting prerequisites are present."
                      : "At least one creative and one targeting rule are required."}
                  </p>
                  {submit.isError && (
                    <div className="form-error" role="alert">
                      {submit.error.message}
                    </div>
                  )}
                  <button
                    disabled={
                      submit.isPending ||
                      selected.status !== "DRAFT" ||
                      !selected.creatives.length ||
                      !selected.targetingRules.length
                    }
                    onClick={() => submit.mutate()}
                  >
                    {submit.isPending ? "Submitting…" : "Submit for review"}
                  </button>
                </div>
              </article>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
function Status({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <main className="centered">
      <div className="status-card">
        <h1>{text}</h1>
        {action}
      </div>
    </main>
  );
}

async function inspectMedia(file: File, format: CreativeValues["format"]) {
  if (format === "STATIC_IMAGE") { const bitmap = await createImageBitmap(file); try { return { width: bitmap.width, height: bitmap.height }; } finally { bitmap.close(); } }
  if (format === "SHORT_VIDEO") return new Promise<{ durationSeconds: number }>((resolve, reject) => { const video = document.createElement("video"); const url = URL.createObjectURL(file); video.preload = "metadata"; video.onloadedmetadata = () => { const durationSeconds = Math.ceil(video.duration); URL.revokeObjectURL(url); Number.isFinite(durationSeconds) && durationSeconds > 0 ? resolve({ durationSeconds }) : reject(new Error("Unable to read video duration")); }; video.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Unable to inspect video")); }; video.src = url; });
  return {};
}

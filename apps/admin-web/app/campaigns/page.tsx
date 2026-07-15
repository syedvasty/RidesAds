"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminShell } from "../../components/admin-shell";
type Creative = {
  id: string;
  name: string;
  format: string;
  approvalStatus: string;
  destinationUrl?: string;
  mediaUrl?: string;
  reviewReason?: string;
};
type Campaign = {
  id: string;
  name: string;
  status: string;
  budgetCents: number;
  advertiser: { name: string };
  reviewReason?: string;
  creatives: Array<{ creative: Creative }>;
  targetingRules: Array<{ id: string; type: string }>;
};
async function api(path = "campaigns", init?: RequestInit) {
  const response = await fetch(`/api/reviews/${path}`, init);
  if (response.status === 401) throw new Error("AUTHENTICATION_REQUIRED");
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? "Review action failed");
  return payload;
}
export default function CampaignReviews() {
  const router = useRouter();
  const client = useQueryClient();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const queue = useQuery<Campaign[]>({
    queryKey: ["campaign-reviews"],
    queryFn: () => api(),
  });
  useEffect(() => {
    if (queue.error?.message === "AUTHENTICATION_REQUIRED")
      router.replace("/login");
  }, [queue.error, router]);
  const review = useMutation({
    mutationFn: async ({
      kind,
      id,
      status,
      name,
    }: {
      kind: "campaigns" | "creatives";
      id: string;
      status: string;
      name: string;
    }) => {
      const reason = reasons[id]?.trim();
      if (!reason || reason.length < 3)
        throw new Error("Enter a reason of at least 3 characters");
      if (
        !window.confirm(
          `Confirm ${friendly(status)} for ${name}? This decision is audited.`,
        )
      )
        throw new Error("Action cancelled");
      return api(`${kind}/${id}/review`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status, reason }),
      });
    },
    onSuccess: (_, variables) => {
      client.invalidateQueries({ queryKey: ["campaign-reviews"] });
      client.invalidateQueries({ queryKey: ["admin-dashboard"] });
      setNotice(
        `${variables.kind === "creatives" ? "Creative" : "Campaign"} decision recorded.`,
      );
    },
  });
  if (queue.isPending) return <Status text="Loading campaign reviews…" />;
  if (queue.isError && queue.error.message !== "AUTHENTICATION_REQUIRED")
    return (
      <Status
        text="Campaign reviews are unavailable."
        action={<button onClick={() => queue.refetch()}>Try again</button>}
      />
    );
  return (
    <AdminShell active="/campaigns">
      <header>
        <div>
          <p className="eyebrow">CONTENT APPROVAL</p>
          <h1>Campaign review</h1>
          <p>Review creatives before approving their parent campaign.</p>
        </div>
      </header>
      {notice && (
        <div className="success-message" role="status">
          {notice}
        </div>
      )}
      {queue.data?.length ? (
        <div className="review-list">
          {queue.data.map((campaign) => (
            <article className="panel review-card" key={campaign.id}>
              <div className="review-heading">
                <div>
                  <h2>{campaign.name}</h2>
                  <p>
                    {campaign.advertiser.name} ·{" "}
                    {formatMoney(campaign.budgetCents)} ·{" "}
                    {friendly(campaign.status)}
                  </p>
                </div>
                <strong>{campaign.targetingRules.length} target(s)</strong>
              </div>
              <div className="creative-reviews">
                {campaign.creatives.map(({ creative }) => (
                  <article key={creative.id}>
                    <div>
                      <h3>{creative.name}</h3>
                      <p>
                        {friendly(creative.format)} ·{" "}
                        {friendly(creative.approvalStatus)}
                      </p>
                      {creative.mediaUrl && <a href={creative.mediaUrl} target="_blank" rel="noreferrer">Inspect uploaded media</a>}
                      {creative.destinationUrl && (
                        <a
                          href={creative.destinationUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open destination safely
                        </a>
                      )}
                    </div>
                    <label htmlFor={`creative-${creative.id}`}>
                      Creative decision reason
                    </label>
                    <textarea
                      id={`creative-${creative.id}`}
                      value={reasons[creative.id] ?? ""}
                      onChange={(event) =>
                        setReasons((current) => ({
                          ...current,
                          [creative.id]: event.target.value,
                        }))
                      }
                    />
                    <div className="button-row">
                      <button
                        onClick={() =>
                          review.mutate({
                            kind: "creatives",
                            id: creative.id,
                            status: "APPROVED",
                            name: creative.name,
                          })
                        }
                      >
                        Approve creative
                      </button>
                      <button
                        className="danger-button"
                        onClick={() =>
                          review.mutate({
                            kind: "creatives",
                            id: creative.id,
                            status: "REJECTED",
                            name: creative.name,
                          })
                        }
                      >
                        Reject creative
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <div className="campaign-decision">
                <label htmlFor={`campaign-${campaign.id}`}>
                  Campaign decision reason
                </label>
                <textarea
                  id={`campaign-${campaign.id}`}
                  value={reasons[campaign.id] ?? ""}
                  onChange={(event) =>
                    setReasons((current) => ({
                      ...current,
                      [campaign.id]: event.target.value,
                    }))
                  }
                />
                <div className="button-row">
                  <button
                    disabled={campaign.creatives.some(
                      (item) => item.creative.approvalStatus !== "APPROVED",
                    )}
                    onClick={() =>
                      review.mutate({
                        kind: "campaigns",
                        id: campaign.id,
                        status: "APPROVED",
                        name: campaign.name,
                      })
                    }
                  >
                    Approve campaign
                  </button>
                  <button
                    className="danger-button"
                    onClick={() =>
                      review.mutate({
                        kind: "campaigns",
                        id: campaign.id,
                        status: "REJECTED",
                        name: campaign.name,
                      })
                    }
                  >
                    Reject campaign
                  </button>
                </div>
                <p>
                  {campaign.creatives.some(
                    (item) => item.creative.approvalStatus !== "APPROVED",
                  )
                    ? "Approve every creative before approving this campaign."
                    : "All creative approvals are present."}
                </p>
              </div>
              {review.isError &&
                review.error.message !== "Action cancelled" && (
                  <div className="form-error" role="alert">
                    {review.error.message}
                  </div>
                )}
            </article>
          ))}
        </div>
      ) : (
        <div className="panel empty">
          <h2>Campaign queue is clear</h2>
          <p>No submitted campaigns require review.</p>
        </div>
      )}
    </AdminShell>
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
function friendly(value: string) {
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^./, (letter) => letter.toUpperCase());
}
function formatMoney(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

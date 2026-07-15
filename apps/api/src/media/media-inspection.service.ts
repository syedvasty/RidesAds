import { BadRequestException, Injectable } from "@nestjs/common";
import sharp from "sharp";
import { PrismaService } from "../prisma.service";
import { StorageService } from "../storage/storage.service";

export type SubjectType = "CREATIVE" | "DRIVER_DOCUMENT" | "SUPPORT_ATTACHMENT";
@Injectable()
export class MediaInspectionService {
  constructor(
    private readonly db: PrismaService,
    private readonly storage: StorageService,
  ) {}
  async inspect(subjectType: SubjectType, id: string) {
    const subject = await this.subject(subjectType, id);
    if (!subject) throw new BadRequestException("Media subject not found");
    await this.status(subjectType, id, "SCANNING");
    try {
      const bytes = await this.storage.bytes(subject.storageKey);
      assertMediaSignature(bytes, subject.mimeType);
      await this.malwareScan(bytes, subject.mimeType, id);
      let processedStorageKey: string | undefined;
      let thumbnailStorageKey: string | undefined;
      if (subjectType === "CREATIVE" && subject.mimeType.startsWith("image/")) {
        const base = `processed/creatives/${id}`;
        const processed = await sharp(bytes)
          .rotate()
          .resize({
            width: 1920,
            height: 1080,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 82 })
          .toBuffer();
        const thumbnail = await sharp(bytes)
          .rotate()
          .resize({
            width: 640,
            height: 360,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 72 })
          .toBuffer();
        processedStorageKey = await this.storage.put(
          `${base}/display.webp`,
          processed,
          "image/webp",
        );
        thumbnailStorageKey = await this.storage.put(
          `${base}/thumbnail.webp`,
          thumbnail,
          "image/webp",
        );
      }
      if (subjectType === "CREATIVE" && subject.mimeType === "video/mp4") {
        const processor = process.env.MEDIA_PROCESSOR_URL;
        if (!processor)
          throw new Error("MEDIA_PROCESSOR_URL is required for video");
        const source = await this.storage.signedDownload(subject.storageKey);
        const response = await fetch(processor, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(process.env.MEDIA_PROCESSOR_API_KEY
              ? {
                  authorization: `Bearer ${process.env.MEDIA_PROCESSOR_API_KEY}`,
                }
              : {}),
          },
          body: JSON.stringify({
            creativeId: id,
            sourceUrl: source.url,
            targetPrefix: `processed/creatives/${id}`,
          }),
        });
        if (!response.ok)
          throw new Error(
            `Video processor rejected media (${response.status})`,
          );
        const result = (await response.json()) as {
          processedStorageKey?: string;
          thumbnailStorageKey?: string;
        };
        if (!result.processedStorageKey)
          throw new Error("Video processor returned no processed object");
        processedStorageKey = result.processedStorageKey;
        thumbnailStorageKey = result.thumbnailStorageKey;
      }
      if (subjectType === "CREATIVE")
        await this.db.creative.update({
          where: { id },
          data: {
            moderationStatus: "CLEAN",
            processedStorageKey,
            thumbnailStorageKey,
          },
        });
      else await this.status(subjectType, id, "CLEAN");
      return { clean: true, processedStorageKey, thumbnailStorageKey };
    } catch (error) {
      await this.status(subjectType, id, "REJECTED");
      throw error;
    }
  }
  private async subject(type: SubjectType, id: string) {
    if (type === "CREATIVE")
      return this.db.creative
        .findUnique({
          where: { id },
          select: { storageKey: true, mimeType: true },
        })
        .then((value) =>
          value?.storageKey && value.mimeType
            ? { storageKey: value.storageKey, mimeType: value.mimeType }
            : null,
        );
    if (type === "DRIVER_DOCUMENT")
      return this.db.driverDocument.findUnique({
        where: { id },
        select: { storageKey: true, mimeType: true },
      });
    return this.db.supportAttachment.findUnique({
      where: { id },
      select: { storageKey: true, mimeType: true },
    });
  }
  private status(type: SubjectType, id: string, status: string) {
    if (type === "CREATIVE")
      return this.db.creative.update({
        where: { id },
        data: { moderationStatus: status },
      });
    if (type === "DRIVER_DOCUMENT")
      return this.db.driverDocument.update({
        where: { id },
        data: { scanStatus: status },
      });
    return this.db.supportAttachment.update({
      where: { id },
      data: { scanStatus: status },
    });
  }
  private async malwareScan(bytes: Buffer, mimeType: string, fileName: string) {
    const url = process.env.MALWARE_SCANNER_URL;
    if (!url) throw new Error("MALWARE_SCANNER_URL is required");
    const form = new FormData();
    const content = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;
    form.append("file", new Blob([content], { type: mimeType }), fileName);
    const response = await fetch(url, {
      method: "POST",
      headers: process.env.MALWARE_SCANNER_API_KEY
        ? { authorization: `Bearer ${process.env.MALWARE_SCANNER_API_KEY}` }
        : {},
      body: form,
    });
    if (!response.ok)
      throw new Error(`Malware scanner failed (${response.status})`);
    const result = (await response.json()) as {
      clean?: boolean;
      threat?: string;
    };
    if (result.clean !== true)
      throw new BadRequestException(
        result.threat
          ? "Malware detected"
          : "Scanner did not certify media as clean",
      );
  }
}

export function assertMediaSignature(bytes: Buffer, mime: string) {
  let ok = false;
  if (mime === "image/jpeg")
    ok = bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  else if (mime === "image/png")
    ok = bytes
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  else if (mime === "image/webp")
    ok = bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP";
  else if (mime === "application/pdf") ok = bytes.subarray(0, 5).toString() === "%PDF-";
  else if (mime === "video/mp4") ok = bytes.subarray(4, 8).toString() === "ftyp";
  else if (mime === "text/plain") ok = !bytes.includes(0);
  if (!ok) throw new BadRequestException("File signature does not match declared media type");
}

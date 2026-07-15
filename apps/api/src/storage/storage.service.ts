import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class StorageService {
  private readonly bucket = process.env.S3_BUCKET ?? '';
  private readonly client: S3Client;

  constructor() {
    this.client = new S3Client({
      region: process.env.S3_REGION ?? 'us-east-1',
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: String(process.env.S3_FORCE_PATH_STYLE ?? 'false') === 'true',
    });
  }

  private assertConfigured() { if (!this.bucket) throw new ServiceUnavailableException('Private object storage is not configured'); }

  async signedUpload(key: string, contentType: string, sizeBytes: number) {
    this.assertConfigured();
    const expiresInSeconds = 900;
    const command = new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: contentType, ContentLength: sizeBytes, ServerSideEncryption: process.env.S3_SERVER_SIDE_ENCRYPTION === 'aws:kms' ? 'aws:kms' : 'AES256', ...(process.env.S3_KMS_KEY_ID ? { SSEKMSKeyId: process.env.S3_KMS_KEY_ID } : {}) });
    return { method: 'PUT', url: await getSignedUrl(this.client, command, { expiresIn: expiresInSeconds }), expiresInSeconds, headers: { 'content-type': contentType }, private: true };
  }

  async signedDownload(key: string) {
    this.assertConfigured();
    const expiresInSeconds = 300;
    return { url: await getSignedUrl(this.client, new GetObjectCommand({ Bucket: this.bucket, Key: key }), { expiresIn: expiresInSeconds }), expiresInSeconds };
  }

  async inspect(key: string) { this.assertConfigured(); const object = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key })); return { sizeBytes: object.ContentLength, contentType: object.ContentType, encryption: object.ServerSideEncryption, etag: object.ETag }; }
  async bytes(key: string, maximumBytes = 55_000_000) { this.assertConfigured(); const response = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key })); if (!response.Body) throw new ServiceUnavailableException('Stored object has no body'); const value = await response.Body.transformToByteArray(); if (value.byteLength > maximumBytes) throw new ServiceUnavailableException('Stored object exceeds inspection limit'); return Buffer.from(value); }
  async put(key: string, body: Buffer, contentType: string) { this.assertConfigured(); await this.client.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType, ServerSideEncryption: process.env.S3_SERVER_SIDE_ENCRYPTION === 'aws:kms' ? 'aws:kms' : 'AES256', ...(process.env.S3_KMS_KEY_ID ? { SSEKMSKeyId: process.env.S3_KMS_KEY_ID } : {}) })); return key; }
}

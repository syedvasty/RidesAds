import { BadRequestException } from '@nestjs/common';
import type { CreateCreativeDto } from './campaign.dto';

export const CREATIVE_SPECIFICATIONS = {
  STATIC_IMAGE: { mimeTypes: ['image/jpeg','image/png','image/webp'], maxBytes: 10_000_000, minWidth: 1024, minHeight: 600 },
  SHORT_VIDEO: { mimeTypes: ['video/mp4'], maxBytes: 50_000_000, maxDurationSeconds: 30 }
} as const;

export function validateCreative(dto: CreateCreativeDto) {
  if (dto.format === 'STATIC_IMAGE') {
    const spec = CREATIVE_SPECIFICATIONS.STATIC_IMAGE;
    if (!dto.mimeType || !(spec.mimeTypes as readonly string[]).includes(dto.mimeType)) throw new BadRequestException('Unsupported image type');
    if (!dto.sizeBytes || dto.sizeBytes > spec.maxBytes) throw new BadRequestException('Image exceeds the 10 MB limit');
    if (!dto.width || !dto.height || dto.width < spec.minWidth || dto.height < spec.minHeight) throw new BadRequestException('Image must be at least 1024×600');
  }
  if (dto.format === 'SHORT_VIDEO') {
    const spec = CREATIVE_SPECIFICATIONS.SHORT_VIDEO;
    if (dto.mimeType !== 'video/mp4') throw new BadRequestException('Video must be MP4');
    if (!dto.sizeBytes || dto.sizeBytes > spec.maxBytes) throw new BadRequestException('Video exceeds the 50 MB limit');
    if (!dto.durationSeconds || dto.durationSeconds > spec.maxDurationSeconds) throw new BadRequestException('Video must be 30 seconds or shorter');
  }
  if (dto.format === 'QR_OFFER' && !dto.destinationUrl) throw new BadRequestException('QR offers require a destination URL');
}

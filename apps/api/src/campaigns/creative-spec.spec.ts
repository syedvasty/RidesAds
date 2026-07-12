import { describe, expect, it } from 'vitest';
import { validateCreative } from './creative-spec';
describe('creative specifications', () => {
  it('accepts a compliant display image', () => expect(() => validateCreative({ name: 'Offer', format: 'STATIC_IMAGE', mimeType: 'image/png', sizeBytes: 2_000_000, width: 1920, height: 1080 })).not.toThrow());
  it('rejects oversized videos', () => expect(() => validateCreative({ name: 'Long ad', format: 'SHORT_VIDEO', mimeType: 'video/mp4', sizeBytes: 2_000_000, durationSeconds: 31 })).toThrow(/30 seconds/));
  it('requires destinations for QR offers', () => expect(() => validateCreative({ name: 'Scan', format: 'QR_OFFER' })).toThrow(/destination/));
});

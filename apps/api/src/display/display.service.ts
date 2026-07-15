import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { createHash } from 'node:crypto';
import { PrismaService } from '../prisma.service';
import type { AuthenticatedDevice } from '../devices/device-auth.guard';
import { HeartbeatDto, ManifestQueryDto, TelemetryBatchDto } from './display.dto';
import { campaignIsEligible } from './selection';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class DisplayService {
  constructor(private readonly db: PrismaService, private readonly storage: StorageService) {}
  async heartbeat(device: AuthenticatedDevice, dto: HeartbeatDto) {
    const status = !dto.locationPermission ? 'MISSING_LOCATION_PERMISSION' : dto.isPlaying && dto.foreground && dto.screenActive ? 'PLAYING' : 'ONLINE';
    const activeRide = await this.activeRide(device.id);
    await this.db.$transaction([
      this.db.device.update({ where: { id: device.id }, data: { status, lastHeartbeatAt: new Date() } }),
      this.db.displayTelemetryEvent.create({ data: { deviceId: device.id, rideSessionId: activeRide?.id, idempotencyKey: crypto.randomUUID(), type: 'HEARTBEAT', occurredAt: new Date(), payload: dto as unknown as Prisma.InputJsonValue } })
    ]);
    return { serverTime: new Date(), status, nextHeartbeatSeconds: 30 };
  }
  async manifest(device: AuthenticatedDevice, query: ManifestQueryDto) {
    const activeRide = await this.activeRide(device.id);
    const point = `POINT(${query.longitude} ${query.latitude})`;
    const matching = await this.db.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Geofence" WHERE "geometry" IS NOT NULL AND (ST_Covers("geometry"::geometry, ST_GeomFromText(${point}, 4326)) OR ST_DWithin("geometry", ST_GeomFromText(${point}, 4326)::geography, 5000))`;
    const candidates = await this.db.campaign.findMany({ where: { status: { in: ['APPROVED','SCHEDULED','ACTIVE'] } }, include: { targetingRules: true, creatives: { include: { creative: true } } }, orderBy: [{ priority: 'desc' }, { updatedAt: 'desc' }] });
    const now = new Date();
    const eligible = candidates.filter(candidate => campaignIsEligible(candidate, now, device.type, new Set(matching.map(item => item.id))));
    const approved = eligible.flatMap(campaign => campaign.creatives.filter(item => item.creative.approvalStatus === 'APPROVED').map(item => ({ campaign, creative: item.creative })));
    const ads = await Promise.all(approved.map(async ({ campaign, creative }) => { const deliveryKey=creative.processedStorageKey??creative.storageKey;return { id: `ad-${campaign.id}-${creative.id}`, kind: creative.format, campaignId: campaign.id, creativeId: creative.id, title: creative.name, durationSeconds: creative.durationSeconds ?? (creative.format === 'STATIC_IMAGE' ? 10 : 12), mediaUrl: deliveryKey ? (await this.storage.signedDownload(deliveryKey)).url : null, destinationUrl: creative.destinationUrl, muted: true } }));
    const fallback = [{ id: 'welcome-chicago', kind: 'WELCOME', title: 'Welcome to Chicago', durationSeconds: 8, body: 'Local tips, offers, and useful information for your ride.' }, { id: 'local-riverwalk', kind: 'LOCAL_INFO', title: 'Explore the Chicago Riverwalk', durationSeconds: 10, body: 'Dining, architecture, and public spaces along the river.' }, { id: 'trivia-flag', kind: 'TRIVIA', title: 'Chicago trivia', durationSeconds: 9, body: 'The city flag’s four stars each represent a major event in Chicago history.' }];
    const playlist = ads.length ? [fallback[0], ads[0], fallback[1], ...(ads[1] ? [ads[1]] : []), fallback[2], ...ads.slice(2)] : fallback;
    const version = createHash('sha256').update(JSON.stringify(playlist)).digest('hex').slice(0, 24);
    if (query.knownVersion === version) return { version, activeRideSessionId: activeRide?.id ?? null, unchanged: true, generatedAt: now, expiresAt: new Date(now.getTime() + 15 * 60_000), playlist: [] };
    return { version, activeRideSessionId: activeRide?.id ?? null, unchanged: false, generatedAt: now, expiresAt: new Date(now.getTime() + 15 * 60_000), policy: { advertisingPercent: 45, minimumAdSpacingItems: 1, maxCreativeRepeatsPerHour: 3, videoMuted: true }, playlist };
  }
  async telemetry(device: AuthenticatedDevice, dto: TelemetryBatchDto) {
    const activeRide = await this.activeRide(device.id);
    const suppliedIds = [...new Set(dto.events.flatMap(event => event.rideSessionId ? [event.rideSessionId] : []))];
    const validRides = suppliedIds.length ? new Set((await this.db.passengerRideSession.findMany({ where: { id: { in: suppliedIds }, displayDeviceId: device.id }, select: { id: true } })).map(item => item.id)) : new Set<string>();
    const result = await this.db.displayTelemetryEvent.createMany({ skipDuplicates: true, data: dto.events.map(event => ({ deviceId: device.id, rideSessionId: event.rideSessionId && validRides.has(event.rideSessionId) ? event.rideSessionId : activeRide?.id, idempotencyKey: event.idempotencyKey, type: event.type, occurredAt: new Date(event.occurredAt), payload: event.payload as Prisma.InputJsonValue })) });
    return { accepted: result.count, received: dto.events.length, duplicates: dto.events.length - result.count, serverTime: new Date() };
  }
  private activeRide(deviceId:string){return this.db.passengerRideSession.findFirst({where:{displayDeviceId:deviceId,status:'ACTIVE'},orderBy:{startedAt:'desc'},select:{id:true}})}
}

import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateGeofenceDto } from './geofence.dto';
import type { Prisma } from '@prisma/client';

export function assertGeoJson(value: Record<string, unknown>) {
  if (!['Point','Polygon','MultiPolygon'].includes(String(value.type)) || !Array.isArray(value.coordinates)) throw new BadRequestException('GeoJSON must be a Point, Polygon, or MultiPolygon');
}
@Injectable()
export class GeofenceService {
  constructor(private readonly db: PrismaService) {}
  list() { return this.db.geofence.findMany({ orderBy: [{ city: 'asc' }, { name: 'asc' }] }); }
  async create(actorUserId: string, dto: CreateGeofenceDto) {
    assertGeoJson(dto.geoJson);
    const geofence = await this.db.geofence.create({ data: { name: dto.name, kind: dto.kind, geoJson: dto.geoJson as Prisma.InputJsonValue, city: dto.city, state: dto.state?.toUpperCase() } });
    await this.db.$executeRaw`UPDATE "Geofence" SET "geometry" = ST_SetSRID(ST_GeomFromGeoJSON(${JSON.stringify(dto.geoJson)}), 4326)::geography WHERE "id" = ${geofence.id}::uuid`;
    await this.db.auditLog.create({ data: { actorUserId, action: 'GEOFENCE_CREATED', resourceType: 'Geofence', resourceId: geofence.id } });
    return geofence;
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AddDriverDocumentDto, UpdateDriverProfileDto } from './driver.dto';
import { randomUUID } from 'node:crypto';

const REQUIRED_DOCUMENTS = ['DRIVER_LICENSE','VEHICLE_REGISTRATION','INSURANCE','RIDESHARE_PROFILE'];

@Injectable()
export class DriverService {
  constructor(private readonly db: PrismaService) {}
  async getMe(userId: string) {
    return this.db.driverProfile.findUnique({ where: { userId }, include: { vehicles: true, verifications: { include: { documents: true, history: true }, orderBy: { createdAt: 'desc' }, take: 1 }, devices: true } });
  }
  async updateMe(userId: string, dto: UpdateDriverProfileDto) {
    const existing = await this.db.driverProfile.findUnique({ where: { userId }, include: { vehicles: true } });
    const profile = await this.db.driverProfile.upsert({
      where: { userId },
      create: { userId, legalFirstName: dto.legalFirstName, legalLastName: dto.legalLastName, phone: dto.phone, ridesharePlatform: dto.ridesharePlatform, profilePhotoKey: dto.profilePhotoKey, agreementAcceptedAt: dto.agreementAccepted ? new Date() : null },
      update: { legalFirstName: dto.legalFirstName, legalLastName: dto.legalLastName, phone: dto.phone, ridesharePlatform: dto.ridesharePlatform, profilePhotoKey: dto.profilePhotoKey, ...(dto.agreementAccepted ? { agreementAcceptedAt: existing?.agreementAcceptedAt ?? new Date() } : {}) }
    });
    if (existing?.vehicles[0]) await this.db.vehicle.update({ where: { id: existing.vehicles[0].id }, data: { ...dto.vehicle, state: dto.vehicle.state.toUpperCase(), licensePlate: dto.vehicle.licensePlate.toUpperCase() } });
    else await this.db.vehicle.create({ data: { driverId: profile.id, ...dto.vehicle, state: dto.vehicle.state.toUpperCase(), licensePlate: dto.vehicle.licensePlate.toUpperCase() } });
    await this.db.driverVerification.upsert({ where: { id: (await this.latestVerification(profile.id))?.id ?? randomUUID() }, update: {}, create: { driverId: profile.id } });
    return this.getMe(userId);
  }
  async addDocument(userId: string, dto: AddDriverDocumentDto) {
    const profile = await this.db.driverProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Complete the driver profile first');
    const verification = await this.latestVerification(profile.id) ?? await this.db.driverVerification.create({ data: { driverId: profile.id } });
    if (!['DRAFT','ADDITIONAL_INFO_REQUIRED'].includes(verification.status)) throw new BadRequestException('Documents cannot be changed during review');
    const storageKey = `drivers/${profile.id}/verification/${verification.id}/${randomUUID()}-${dto.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const document = await this.db.driverDocument.create({ data: { verificationId: verification.id, type: dto.type, storageKey, mimeType: dto.mimeType, sizeBytes: dto.sizeBytes } });
    return { document, upload: { method: 'PUT', url: `${process.env.S3_ENDPOINT ?? 'http://localhost:9000'}/${process.env.S3_BUCKET ?? 'ridesads-private'}/${storageKey}`, expiresInSeconds: 900, mock: true } };
  }
  async submit(userId: string) {
    const profile = await this.db.driverProfile.findUnique({ where: { userId }, include: { vehicles: true, verifications: { include: { documents: true }, orderBy: { createdAt: 'desc' }, take: 1 } } });
    if (!profile || !profile.agreementAcceptedAt || !profile.vehicles.length) throw new BadRequestException('Profile, vehicle and agreement are required');
    const verification = profile.verifications[0];
    if (!verification || !['DRAFT','ADDITIONAL_INFO_REQUIRED'].includes(verification.status)) throw new BadRequestException('Verification cannot be submitted');
    const present = new Set(verification.documents.map(document => document.type));
    const missing = REQUIRED_DOCUMENTS.filter(type => !present.has(type));
    if (missing.length) throw new BadRequestException(`Missing required documents: ${missing.join(', ')}`);
    return this.db.$transaction(async tx => {
      const updated = await tx.driverVerification.update({ where: { id: verification.id }, data: { status: 'SUBMITTED', submittedAt: new Date(), reviewReason: null } });
      await tx.verificationAudit.create({ data: { verificationId: verification.id, fromStatus: verification.status, toStatus: 'SUBMITTED', actorUserId: userId } });
      await tx.auditLog.create({ data: { actorUserId: userId, action: 'DRIVER_VERIFICATION_SUBMITTED', resourceType: 'DriverVerification', resourceId: verification.id } });
      return updated;
    });
  }
  private latestVerification(driverId: string) { return this.db.driverVerification.findFirst({ where: { driverId }, orderBy: { createdAt: 'desc' } }); }
}

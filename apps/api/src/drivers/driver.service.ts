import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AddDriverDocumentDto, UpdateDriverProfileDto } from './driver.dto';
import { randomUUID } from 'node:crypto';
import { StorageService } from '../storage/storage.service';
import { QueueService } from '../queue/queue.service';

const REQUIRED_DOCUMENTS = ['DRIVER_LICENSE','VEHICLE_REGISTRATION','INSURANCE','RIDESHARE_PROFILE'];

@Injectable()
export class DriverService {
  constructor(private readonly db: PrismaService, private readonly storage: StorageService, private readonly queue: QueueService) {}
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
    return { document, upload: await this.storage.signedUpload(storageKey, dto.mimeType, dto.sizeBytes) };
  }
  async completeDocument(userId:string,id:string){const document=await this.db.driverDocument.findFirst({where:{id,verification:{driver:{userId}}}});if(!document)throw new NotFoundException('Driver document not found');const object=await this.storage.inspect(document.storageKey);if(object.sizeBytes!==document.sizeBytes||object.contentType!==document.mimeType)throw new BadRequestException('Uploaded document metadata does not match');const updated=await this.db.driverDocument.update({where:{id},data:{scanStatus:'QUEUED_FOR_SCAN'}});await this.queue.enqueue('MEDIA_INSPECTION',{subjectType:'DRIVER_DOCUMENT',subjectId:id},`media:driver-document:${id}`);return updated;}
  async submit(userId: string) {
    const profile = await this.db.driverProfile.findUnique({ where: { userId }, include: { vehicles: true, verifications: { include: { documents: true }, orderBy: { createdAt: 'desc' }, take: 1 } } });
    if (!profile || !profile.agreementAcceptedAt || !profile.vehicles.length) throw new BadRequestException('Profile, vehicle and agreement are required');
    const verification = profile.verifications[0];
    if (!verification || !['DRAFT','ADDITIONAL_INFO_REQUIRED'].includes(verification.status)) throw new BadRequestException('Verification cannot be submitted');
    const present = new Set(verification.documents.map(document => document.type));
    const missing = REQUIRED_DOCUMENTS.filter(type => !present.has(type));
    if (missing.length) throw new BadRequestException(`Missing required documents: ${missing.join(', ')}`);
    const unsafe=verification.documents.filter(document=>document.scanStatus!=='CLEAN');if(unsafe.length)throw new BadRequestException('Every document must pass security scanning before submission');
    return this.db.$transaction(async tx => {
      const updated = await tx.driverVerification.update({ where: { id: verification.id }, data: { status: 'SUBMITTED', submittedAt: new Date(), reviewReason: null } });
      await tx.verificationAudit.create({ data: { verificationId: verification.id, fromStatus: verification.status, toStatus: 'SUBMITTED', actorUserId: userId } });
      await tx.auditLog.create({ data: { actorUserId: userId, action: 'DRIVER_VERIFICATION_SUBMITTED', resourceType: 'DriverVerification', resourceId: verification.id } });
      return updated;
    });
  }
  private latestVerification(driverId: string) { return this.db.driverVerification.findFirst({ where: { driverId }, orderBy: { createdAt: 'desc' } }); }
}

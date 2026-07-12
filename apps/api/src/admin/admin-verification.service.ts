import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { VerificationStatus } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { ReviewVerificationDto } from './admin-verification.dto';

const ALLOWED: Record<VerificationStatus, VerificationStatus[]> = {
  DRAFT: [], SUBMITTED: ['UNDER_REVIEW','APPROVED','REJECTED','ADDITIONAL_INFO_REQUIRED'], UNDER_REVIEW: ['APPROVED','REJECTED','ADDITIONAL_INFO_REQUIRED'], ADDITIONAL_INFO_REQUIRED: ['UNDER_REVIEW'], APPROVED: ['SUSPENDED'], REJECTED: [], SUSPENDED: ['APPROVED']
};
export function canTransitionVerification(from: VerificationStatus, to: VerificationStatus) { return ALLOWED[from].includes(to); }

@Injectable()
export class AdminVerificationService {
  constructor(private readonly db: PrismaService) {}
  queue() { return this.db.driverVerification.findMany({ where: { status: { in: ['SUBMITTED','UNDER_REVIEW','ADDITIONAL_INFO_REQUIRED'] } }, include: { driver: { include: { user: { select: { id: true, email: true } }, vehicles: true } }, documents: true, history: { orderBy: { createdAt: 'asc' } } }, orderBy: { submittedAt: 'asc' } }); }
  async review(id: string, actorUserId: string, dto: ReviewVerificationDto) {
    const verification = await this.db.driverVerification.findUnique({ where: { id } });
    if (!verification) throw new NotFoundException('Verification not found');
    if (!canTransitionVerification(verification.status, dto.status)) throw new BadRequestException(`Cannot transition ${verification.status} to ${dto.status}`);
    if (['ADDITIONAL_INFO_REQUIRED','REJECTED','SUSPENDED'].includes(dto.status) && !dto.reason) throw new BadRequestException('A reason is required for this action');
    return this.db.$transaction(async tx => {
      const updated = await tx.driverVerification.update({ where: { id }, data: { status: dto.status, reviewedAt: new Date(), reviewReason: dto.reason ?? null } });
      await tx.verificationAudit.create({ data: { verificationId: id, fromStatus: verification.status, toStatus: dto.status, reason: dto.reason, actorUserId } });
      await tx.auditLog.create({ data: { actorUserId, action: `DRIVER_VERIFICATION_${dto.status}`, resourceType: 'DriverVerification', resourceId: id, reason: dto.reason } });
      return updated;
    });
  }
}

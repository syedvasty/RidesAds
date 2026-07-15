import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { CampaignStatus } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { ReviewCampaignDto, ReviewCreativeDto } from './admin-campaign.dto';
import { StorageService } from '../storage/storage.service';

const CAMPAIGN_TRANSITIONS: Partial<Record<CampaignStatus, CampaignStatus[]>> = { SUBMITTED: ['UNDER_REVIEW','APPROVED','REJECTED'], UNDER_REVIEW: ['APPROVED','REJECTED'] };
export const canReviewCampaign = (from: CampaignStatus, to: CampaignStatus) => CAMPAIGN_TRANSITIONS[from]?.includes(to) ?? false;

@Injectable()
export class AdminCampaignService {
  constructor(private readonly db: PrismaService, private readonly storage?: StorageService) {}
  async queue() { const campaigns=await this.db.campaign.findMany({ where: { status: { in: ['SUBMITTED','UNDER_REVIEW'] } }, include: { advertiser: true, creatives: { include: { creative: true } }, targetingRules: true, history: true }, orderBy: { submittedAt: 'asc' } }); return Promise.all(campaigns.map(async campaign=>({...campaign,creatives:await Promise.all(campaign.creatives.map(async item=>({...item,creative:{...item.creative,mediaUrl:item.creative.storageKey&&this.storage?(await this.storage.signedDownload(item.creative.storageKey)).url:null}})))}))); }
  async reviewCampaign(id: string, actorUserId: string, dto: ReviewCampaignDto) {
    const campaign = await this.db.campaign.findUnique({ where: { id }, include: { creatives: { include: { creative: true } } } });
    if (!campaign) throw new NotFoundException('Campaign not found');
    if (!canReviewCampaign(campaign.status, dto.status)) throw new BadRequestException(`Cannot transition ${campaign.status} to ${dto.status}`);
    if (dto.status === 'REJECTED' && !dto.reason) throw new BadRequestException('A rejection reason is required');
    if (dto.status === 'APPROVED' && campaign.creatives.some(item => item.creative.approvalStatus !== 'APPROVED')) throw new BadRequestException('Every campaign creative must be approved first');
    return this.db.$transaction(async tx => {
      const updated = await tx.campaign.update({ where: { id }, data: { status: dto.status, reviewedAt: new Date(), reviewReason: dto.reason ?? null } });
      await tx.campaignAudit.create({ data: { campaignId: id, fromStatus: campaign.status, toStatus: dto.status, actorUserId, reason: dto.reason } });
      await tx.auditLog.create({ data: { actorUserId, action: `CAMPAIGN_${dto.status}`, resourceType: 'Campaign', resourceId: id, reason: dto.reason } });
      return updated;
    });
  }
  async reviewCreative(id: string, actorUserId: string, dto: ReviewCreativeDto) {
    const creative = await this.db.creative.findUnique({ where: { id } });
    if (!creative) throw new NotFoundException('Creative not found');
    if (dto.status === 'APPROVED' && creative.storageKey && creative.moderationStatus !== 'CLEAN') throw new BadRequestException('Media has not passed security processing');
    if (dto.status === 'REJECTED' && !dto.reason) throw new BadRequestException('A rejection reason is required');
    return this.db.$transaction(async tx => {
      const updated = await tx.creative.update({ where: { id }, data: { approvalStatus: dto.status, moderationStatus: 'REVIEWED', reviewReason: dto.reason ?? null } });
      await tx.auditLog.create({ data: { actorUserId, action: `CREATIVE_${dto.status}`, resourceType: 'Creative', resourceId: id, reason: dto.reason } });
      return updated;
    });
  }
}

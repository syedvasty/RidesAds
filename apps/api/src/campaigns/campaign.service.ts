import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { randomUUID } from 'node:crypto';
import { AddTargetingRuleDto, AttachCreativeDto, CreateCampaignDto, CreateCreativeDto, UpdateCampaignDto } from './campaign.dto';
import { validateCreative } from './creative-spec';
import type { Prisma } from '@prisma/client';
import { StorageService } from '../storage/storage.service';
import { QueueService } from '../queue/queue.service';

@Injectable()
export class CampaignService {
  constructor(private readonly db: PrismaService, private readonly storage: StorageService, private readonly queue?: QueueService) {}
  async list(userId: string) {
    const membership = await this.membership(userId);
    return this.db.campaign.findMany({ where: { advertiserId: membership.advertiserId }, include: { creatives: { include: { creative: true } }, targetingRules: true }, orderBy: { updatedAt: 'desc' } });
  }
  async create(userId: string, dto: CreateCampaignDto) {
    const membership = await this.membership(userId, true);
    this.validateSchedule(dto);
    return this.db.campaign.create({ data: { advertiserId: membership.advertiserId, name: dto.name, budgetCents: dto.budgetCents, startsAt: dto.startsAt ? new Date(dto.startsAt) : null, endsAt: dto.endsAt ? new Date(dto.endsAt) : null, priority: dto.priority ?? 0 } });
  }
  async update(userId: string, id: string, dto: UpdateCampaignDto) {
    const campaign = await this.ownedCampaign(userId, id, true);
    if (!['DRAFT','REJECTED'].includes(campaign.status)) throw new BadRequestException('Only draft or rejected campaigns can be edited');
    this.validateSchedule(dto);
    return this.db.campaign.update({ where: { id }, data: { name: dto.name, budgetCents: dto.budgetCents, startsAt: dto.startsAt ? new Date(dto.startsAt) : null, endsAt: dto.endsAt ? new Date(dto.endsAt) : null, priority: dto.priority ?? campaign.priority, status: 'DRAFT', reviewReason: null } });
  }
  async duplicate(userId: string, id: string) {
    const source = await this.ownedCampaign(userId, id, true);
    return this.db.$transaction(async tx => {
      const copy = await tx.campaign.create({ data: { advertiserId: source.advertiserId, name: `${source.name} (copy)`, budgetCents: source.budgetCents, startsAt: source.startsAt, endsAt: source.endsAt, priority: source.priority } });
      const [creatives, rules] = await Promise.all([this.db.campaignCreative.findMany({ where: { campaignId: id } }), this.db.targetingRule.findMany({ where: { campaignId: id } })]);
      if (creatives.length) await tx.campaignCreative.createMany({ data: creatives.map(item => ({ campaignId: copy.id, creativeId: item.creativeId })) });
      if (rules.length) await tx.targetingRule.createMany({ data: rules.map(rule => ({ campaignId: copy.id, type: rule.type, config: rule.config as Prisma.InputJsonValue })) });
      return copy;
    });
  }
  async createCreative(userId: string, dto: CreateCreativeDto) {
    const membership = await this.membership(userId, true);
    validateCreative(dto);
    const storageKey = ['STATIC_IMAGE','SHORT_VIDEO'].includes(dto.format) ? `advertisers/${membership.advertiserId}/creatives/${randomUUID()}` : null;
    const creative = await this.db.creative.create({ data: { advertiserId: membership.advertiserId, name: dto.name, format: dto.format, storageKey, mimeType: dto.mimeType, sizeBytes: dto.sizeBytes, width: dto.width, height: dto.height, durationSeconds: dto.durationSeconds, destinationUrl: dto.destinationUrl, moderationStatus: storageKey ? 'QUARANTINED' : 'NOT_REQUIRED' } });
    return { creative, upload: storageKey ? await this.storage.signedUpload(storageKey, dto.mimeType!, dto.sizeBytes!) : null };
  }
  async completeCreativeUpload(userId: string, id: string) {
    const membership = await this.membership(userId, true);
    const creative = await this.db.creative.findFirst({ where: { id, advertiserId: membership.advertiserId } });
    if (!creative?.storageKey || !creative.mimeType || !creative.sizeBytes) throw new BadRequestException('Creative has no pending media upload');
    const object = await this.storage.inspect(creative.storageKey);
    if (object.sizeBytes !== creative.sizeBytes || object.contentType !== creative.mimeType) throw new BadRequestException('Uploaded media metadata does not match the creative');
    if(!this.queue)throw new BadRequestException('Media queue is unavailable');const updated=await this.db.creative.update({ where: { id }, data: { moderationStatus: 'QUEUED_FOR_SCAN' } }); await this.queue.enqueue('MEDIA_INSPECTION',{subjectType:'CREATIVE',subjectId:id},`media:creative:${id}`); return updated;
  }
  async attachCreative(userId: string, campaignId: string, dto: AttachCreativeDto) {
    const campaign = await this.ownedCampaign(userId, campaignId, true);
    if (campaign.status !== 'DRAFT') throw new BadRequestException('Creatives can only be attached to draft campaigns');
    const creative = await this.db.creative.findFirst({ where: { id: dto.creativeId, advertiserId: campaign.advertiserId } });
    if (!creative) throw new NotFoundException('Creative not found');
    return this.db.campaignCreative.upsert({ where: { campaignId_creativeId: { campaignId, creativeId: dto.creativeId } }, update: {}, create: { campaignId, creativeId: dto.creativeId } });
  }
  async addTargeting(userId: string, campaignId: string, dto: AddTargetingRuleDto) {
    const campaign = await this.ownedCampaign(userId, campaignId, true);
    if (campaign.status !== 'DRAFT') throw new BadRequestException('Targeting can only be changed on draft campaigns');
    if (dto.type === 'GEOFENCE') {
      const geofenceId = dto.config.geofenceId;
      if (typeof geofenceId !== 'string' || !(await this.db.geofence.findUnique({ where: { id: geofenceId } }))) throw new BadRequestException('A valid geofenceId is required');
    }
    return this.db.targetingRule.create({ data: { campaignId, type: dto.type, config: dto.config } });
  }
  async submit(userId: string, id: string) {
    const campaign = await this.ownedCampaign(userId, id, true);
    if (campaign.status !== 'DRAFT') throw new BadRequestException('Only draft campaigns can be submitted');
    const [creativeCount, targetingCount] = await Promise.all([this.db.campaignCreative.count({ where: { campaignId: id } }), this.db.targetingRule.count({ where: { campaignId: id } })]);
    if (!creativeCount || !targetingCount) throw new BadRequestException('At least one creative and targeting rule are required');
    return this.db.$transaction(async tx => {
      const updated = await tx.campaign.update({ where: { id }, data: { status: 'SUBMITTED', submittedAt: new Date() } });
      await tx.campaignAudit.create({ data: { campaignId: id, fromStatus: 'DRAFT', toStatus: 'SUBMITTED', actorUserId: userId } });
      await tx.auditLog.create({ data: { actorUserId: userId, action: 'CAMPAIGN_SUBMITTED', resourceType: 'Campaign', resourceId: id } });
      return updated;
    });
  }
  private async membership(userId: string, write = false) {
    const membership = await this.db.advertiserMember.findFirst({ where: { userId } });
    if (!membership) throw new NotFoundException('Advertiser profile not found');
    if (write && !['OWNER','MANAGER'].includes(membership.role)) throw new ForbiddenException('Owner or manager access required');
    return membership;
  }
  private async ownedCampaign(userId: string, id: string, write = false) {
    const membership = await this.membership(userId, write);
    const campaign = await this.db.campaign.findFirst({ where: { id, advertiserId: membership.advertiserId } });
    if (!campaign) throw new NotFoundException('Campaign not found');
    return campaign;
  }
  private validateSchedule(dto: CreateCampaignDto) { if (dto.startsAt && dto.endsAt && new Date(dto.endsAt) <= new Date(dto.startsAt)) throw new BadRequestException('Campaign end must be after its start'); }
}

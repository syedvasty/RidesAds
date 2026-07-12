import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AddAdvertiserMemberDto, UpsertAdvertiserDto } from './advertiser.dto';

@Injectable()
export class AdvertiserService {
  constructor(private readonly db: PrismaService) {}
  async mine(userId: string) {
    return this.db.advertiser.findFirst({ where: { members: { some: { userId } } }, include: { members: { include: { user: { select: { id: true, email: true, status: true } } } }, campaigns: { orderBy: { updatedAt: 'desc' } } } });
  }
  async upsertMine(userId: string, dto: UpsertAdvertiserDto) {
    const membership = await this.db.advertiserMember.findFirst({ where: { userId, role: 'OWNER' } });
    if (membership) return this.db.advertiser.update({ where: { id: membership.advertiserId }, data: dto });
    return this.db.$transaction(async tx => {
      const advertiser = await tx.advertiser.create({ data: dto });
      await tx.advertiserMember.create({ data: { advertiserId: advertiser.id, userId, role: 'OWNER' } });
      await tx.wallet.create({ data: { advertiserId: advertiser.id } });
      await tx.auditLog.create({ data: { actorUserId: userId, action: 'ADVERTISER_CREATED', resourceType: 'Advertiser', resourceId: advertiser.id } });
      return advertiser;
    });
  }
  async addMember(userId: string, dto: AddAdvertiserMemberDto) {
    const owner = await this.db.advertiserMember.findFirst({ where: { userId, role: { in: ['OWNER','MANAGER'] } } });
    if (!owner) throw new ForbiddenException('Owner or manager access required');
    const target = await this.db.user.findUnique({ where: { email: dto.email.trim().toLowerCase() } });
    if (!target) throw new NotFoundException('User must register before joining an advertiser');
    if (await this.db.advertiserMember.findUnique({ where: { advertiserId_userId: { advertiserId: owner.advertiserId, userId: target.id } } })) throw new ConflictException('User is already a member');
    return this.db.$transaction(async tx => {
      const member = await tx.advertiserMember.create({ data: { advertiserId: owner.advertiserId, userId: target.id, role: dto.role } });
      const role = await tx.role.upsert({ where: { code: 'ADVERTISER_MEMBER' }, update: {}, create: { code: 'ADVERTISER_MEMBER', name: 'advertiser member' } });
      await tx.userRole.upsert({ where: { userId_roleId: { userId: target.id, roleId: role.id } }, update: {}, create: { userId: target.id, roleId: role.id } });
      await tx.auditLog.create({ data: { actorUserId: userId, action: 'ADVERTISER_MEMBER_ADDED', resourceType: 'AdvertiserMember', resourceId: member.id } });
      return member;
    });
  }
}

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { randomBytes, randomUUID } from "node:crypto";
import { CreateCouponDto, CreateOfferDto, RedeemOfferDto } from "./offer.dto";
const code = () => randomBytes(6).toString("base64url").toUpperCase();
@Injectable()
export class OfferService {
  constructor(private readonly db: PrismaService) {}
  async list(userId: string) {
    const member = await this.member(userId, false);
    return this.db.offer.findMany({
      where: { campaign: { advertiserId: member.advertiserId } },
      include: { campaign: { select: { id: true, name: true } }, qrCode: true, coupons: true, _count: { select: { redemptions: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  async create(userId: string, dto: CreateOfferDto) {
    const member = await this.member(userId, true);
    const campaign = await this.db.campaign.findFirst({
      where: { id: dto.campaignId, advertiserId: member.advertiserId },
    });
    if (!campaign) throw new NotFoundException("Campaign not found");
    if (
      dto.endsAt &&
      dto.startsAt &&
      new Date(dto.endsAt) <= new Date(dto.startsAt)
    )
      throw new BadRequestException("Offer end must be after its start");
    return this.db.$transaction(async (tx) => {
      const qr = await tx.qRCode.create({
        data: {
          code: code(),
          campaignId: campaign.id,
          destinationUrl: dto.destinationUrl,
          expiresAt: dto.endsAt ? new Date(dto.endsAt) : null,
          redemptionLimit: dto.redemptionLimit,
        },
      });
      const offer = await tx.offer.create({
        data: {
          campaignId: campaign.id,
          qrCodeId: qr.id,
          title: dto.title,
          terms: dto.terms,
          startsAt: dto.startsAt ? new Date(dto.startsAt) : null,
          endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
          redemptionLimit: dto.redemptionLimit,
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: userId,
          action: "OFFER_CREATED",
          resourceType: "Offer",
          resourceId: offer.id,
        },
      });
      return { ...offer, qrCode: qr };
    });
  }
  async coupon(userId: string, offerId: string, dto: CreateCouponDto) {
    const offer = await this.ownedOffer(userId, offerId, true);
    return this.db.coupon.create({
      data: {
        offerId: offer.id,
        code: (dto.code ?? code()).toUpperCase(),
        maxUses: dto.maxUses,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });
  }
  async landing(qrCode: string) {
    const qr = await this.db.qRCode.findUnique({
      where: { code: qrCode },
      include: { offer: { include: { coupons: true } }, campaign: true },
    });
    if (!qr || !qr.offer) throw new NotFoundException("Offer not found");
    const now = new Date();
    if (
      (qr.expiresAt && qr.expiresAt <= now) ||
      (qr.offer.startsAt && qr.offer.startsAt > now) ||
      (qr.offer.endsAt && qr.offer.endsAt <= now)
    )
      throw new NotFoundException("Offer has expired");
    return {
      code: qr.code,
      title: qr.offer.title,
      terms: qr.offer.terms,
      destinationUrl: qr.destinationUrl,
      coupons: qr.offer.coupons
        .filter((c) => !c.expiresAt || c.expiresAt > now)
        .map((c) => c.code),
      campaignName: qr.campaign?.name,
    };
  }
  async scan(qrCode: string) {
    const qr = await this.db.qRCode.findUnique({ where: { code: qrCode } });
    if (!qr) throw new NotFoundException("Offer not found");
    if (qr.expiresAt && qr.expiresAt <= new Date())
      throw new NotFoundException("Offer has expired");
    await this.db.$transaction([
      this.db.qRScan.create({
        data: { qrCodeId: qr.id, idempotencyKey: randomUUID() },
      }),
      this.db.qRCode.update({
        where: { id: qr.id },
        data: { scanCount: { increment: 1 } },
      }),
    ]);
    return this.landing(qrCode);
  }
  async redeem(qrCode: string, dto: RedeemOfferDto) {
    const qr = await this.db.qRCode.findUnique({
      where: { code: qrCode },
      include: { offer: true },
    });
    if (!qr?.offer) throw new NotFoundException("Offer not found");
    const offer = qr.offer;
    const now = new Date();
    if (
      (offer.endsAt && offer.endsAt <= now) ||
      (offer.redemptionLimit && offer.redemptionCount >= offer.redemptionLimit)
    )
      throw new BadRequestException("Offer is unavailable");
    const existing = await this.db.couponRedemption.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
    });
    if (existing) return { redeemed: true, idempotent: true };
    let couponId: string | undefined;
    if (dto.couponCode) {
      const coupon = await this.db.coupon.findFirst({
        where: { offerId: offer.id, code: dto.couponCode.toUpperCase() },
      });
      if (
        !coupon ||
        (coupon.expiresAt && coupon.expiresAt <= now) ||
        (coupon.maxUses && coupon.useCount >= coupon.maxUses)
      )
        throw new BadRequestException("Coupon is unavailable");
      couponId = coupon.id;
    }
    await this.db.$transaction(async (tx) => {
      await tx.couponRedemption.create({
        data: {
          offerId: offer.id,
          couponId,
          idempotencyKey: dto.idempotencyKey,
        },
      });
      await tx.offer.update({
        where: { id: offer.id },
        data: { redemptionCount: { increment: 1 } },
      });
      if (couponId)
        await tx.coupon.update({
          where: { id: couponId },
          data: { useCount: { increment: 1 } },
        });
    });
    return { redeemed: true, idempotent: false };
  }
  private async member(userId: string, write: boolean) {
    const member = await this.db.advertiserMember.findFirst({
      where: { userId },
    });
    if (!member) throw new NotFoundException("Advertiser profile not found");
    if (write && !["OWNER", "MANAGER"].includes(member.role))
      throw new BadRequestException("Owner or manager access required");
    return member;
  }
  private async ownedOffer(userId: string, id: string, write: boolean) {
    const member = await this.member(userId, write);
    const offer = await this.db.offer.findFirst({
      where: { id, campaign: { advertiserId: member.advertiserId } },
    });
    if (!offer) throw new NotFoundException("Offer not found");
    return offer;
  }
}

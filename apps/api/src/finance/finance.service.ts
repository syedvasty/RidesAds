import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class FinanceService {
  constructor(private readonly db: PrismaService) {}

  async driverSummary(userId: string) {
    const driver = await this.db.driverProfile.findUnique({ where: { userId } });
    if (!driver) throw new NotFoundException('Driver profile not found');
    const entries = await this.db.driverEarningsLedger.findMany({ where: { driverId: driver.id }, orderBy: { createdAt: 'desc' } });
    const sum = (predicate: (entry: typeof entries[number]) => boolean) => entries.filter(predicate).reduce((total, entry) => total + Number(entry.amountCents), 0);
    return { currency: 'USD', todayCents: sum(e => e.createdAt >= new Date(new Date().setHours(0,0,0,0))), thisWeekCents: sum(e => e.createdAt >= new Date(Date.now()-7*86400000)), thisMonthCents: sum(e => e.createdAt >= new Date(new Date().getFullYear(),new Date().getMonth(),1)), pendingCents: sum(e => e.status === 'PENDING_VERIFICATION' || e.status === 'ESTIMATED'), verifiedCents: sum(e => e.status === 'VERIFIED'), availableCents: sum(e => e.status === 'AVAILABLE'), paidCents: sum(e => e.status === 'PAID'), entries: entries.slice(0,50).map(e => ({ ...e, amountCents: Number(e.amountCents) })) };
  }

  async advertiserAnalytics(userId: string) {
    const member = await this.membership(userId);
    const campaigns = await this.db.campaign.findMany({ where: { advertiserId: member.advertiserId }, include: { impressions: true, spend: true, creatives: { include: { creative: true } } } });
    const qualified = campaigns.flatMap(c => c.impressions).filter(i => i.qualified);
    const spend = campaigns.flatMap(c => c.spend).reduce((total,e) => total + Number(e.amountCents), 0);
    const scans = await this.db.qRScan.count({ where: { qrCode: { campaign: { advertiserId: member.advertiserId } } } });
    const byCampaign = campaigns.map(c => { const impressions = c.impressions.filter(i => i.qualified).length; const campaignSpend = c.spend.reduce((total,e) => total + Number(e.amountCents),0); return { campaignId: c.id, name: c.name, qualifiedImpressions: impressions, spendCents: campaignSpend, remainingBudgetCents: Math.max(0,c.budgetCents-campaignSpend), cpmCents: impressions ? Math.round(campaignSpend/impressions*1000) : null }; });
    return { estimated: true, qualifiedImpressions: qualified.length, totalImpressions: campaigns.flatMap(c => c.impressions).length, qrScans: scans, scanRate: qualified.length ? scans/qualified.length : 0, spendCents: spend, remainingBudgetCents: campaigns.reduce((total,c) => total + Math.max(0,c.budgetCents-c.spend.reduce((sum,e) => sum+Number(e.amountCents),0)),0), costPerThousandCents: qualified.length ? Math.round(spend/qualified.length*1000) : null, byCampaign };
  }

  async advertiserBilling(userId: string) {
    const member = await this.membership(userId);
    const advertiser = await this.db.advertiser.findUnique({ where: { id: member.advertiserId }, include: { wallet: true, payments: { orderBy: { createdAt: 'desc' }, take: 100 }, spend: true } });
    if (!advertiser) throw new NotFoundException('Advertiser profile not found');
    const fundedCents = advertiser.payments.filter(item => item.status === 'SUCCEEDED').reduce((sum,item) => sum+Number(item.amountCents),0);
    const spentCents = advertiser.spend.reduce((sum,item) => sum+Number(item.amountCents),0);
    return { currency: advertiser.wallet?.currency ?? 'USD', fundedCents, spentCents, availableCents: Math.max(0,fundedCents-spentCents), payments: advertiser.payments.map(item => ({ ...item, amountCents: Number(item.amountCents) })) };
  }

  async advertiserReport(userId: string) {
    const analytics = await this.advertiserAnalytics(userId);
    const escape = (value: unknown) => `"${String(value ?? '').replaceAll('"','""')}"`;
    return ['Campaign,Qualified impressions,Spend cents,Remaining budget cents,CPM cents', ...analytics.byCampaign.map(item => [item.name,item.qualifiedImpressions,item.spendCents,item.remainingBudgetCents,item.cpmCents ?? ''].map(escape).join(','))].join('\n');
  }

  private async membership(userId: string) { const member = await this.db.advertiserMember.findFirst({ where: { userId } }); if (!member) throw new NotFoundException('Advertiser profile not found'); return member; }
}

import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma.service";
@Injectable()
export class AdminReportingService {
  constructor(private readonly db: PrismaService) {}
  private page<T extends {id:string}>(items:T[],limit:number){const hasMore=items.length>limit;const page=items.slice(0,limit);return{items:page,nextCursor:hasMore?page.at(-1)?.id:null};}
  async auditLogs(query:{cursor?:string;limit:number;search?:string;status?:string;sort:'asc'|'desc'}) { const items=await this.db.auditLog.findMany({where:{...(query.search?{OR:[{action:{contains:query.search,mode:'insensitive'}},{resourceType:{contains:query.search,mode:'insensitive'}},{actor:{email:{contains:query.search,mode:'insensitive'}}}]}:{})},include:{actor:{select:{email:true}}},orderBy:[{createdAt:query.sort},{id:query.sort}],take:query.limit+1,...(query.cursor?{cursor:{id:query.cursor},skip:1}:{})});return this.page(items,query.limit); }
  async devices(query:{cursor?:string;limit:number;search?:string;status?:string;sort:'asc'|'desc'}) { const items=await this.db.device.findMany({where:{...(query.status?{status:query.status as never}:{}),...(query.search?{OR:[{name:{contains:query.search,mode:'insensitive'}},{installId:{contains:query.search,mode:'insensitive'}},{driver:{user:{email:{contains:query.search,mode:'insensitive'}}}}]}:{})},include:{driver:{include:{user:{select:{email:true}}}},pairings:{where:{revokedAt:null},take:1}},orderBy:[{createdAt:query.sort},{id:query.sort}],take:query.limit+1,...(query.cursor?{cursor:{id:query.cursor},skip:1}:{})});return this.page(items,query.limit); }
  async revokeDevice(id:string,actorUserId:string){await this.db.$transaction(async tx=>{const device=await tx.device.findUnique({where:{id}});if(!device)throw new BadRequestException('Device not found');await tx.deviceCredential.updateMany({where:{deviceId:id,revokedAt:null},data:{revokedAt:new Date()}});await tx.devicePairing.updateMany({where:{deviceId:id,revokedAt:null},data:{revokedAt:new Date()}});await tx.device.update({where:{id},data:{driverId:null,status:'UNPAIRED'}});await tx.auditLog.create({data:{actorUserId,action:'DEVICE_ACCESS_REVOKED',resourceType:'Device',resourceId:id}});});}
  async advertisers(query:{cursor?:string;limit:number;search?:string;status?:string;sort:'asc'|'desc'}) { const items=await this.db.advertiser.findMany({where:{...(query.status?{status:query.status}:{}),...(query.search?{OR:[{name:{contains:query.search,mode:'insensitive'}},{legalName:{contains:query.search,mode:'insensitive'}},{members:{some:{user:{email:{contains:query.search,mode:'insensitive'}}}}}]}:{})},include:{members:{include:{user:{select:{email:true,status:true}}}},_count:{select:{campaigns:true,creatives:true,payments:true}}},orderBy:[{createdAt:query.sort},{id:query.sort}],take:query.limit+1,...(query.cursor?{cursor:{id:query.cursor},skip:1}:{})});return this.page(items,query.limit); }
  featureFlags() { return this.db.featureFlag.findMany({ orderBy: { key: "asc" } }); }
  async updateFeatureFlag(key: string, enabled: boolean, actorUserId: string) {
    if (!/^[a-z0-9_.-]{2,80}$/.test(key)) throw new BadRequestException("Invalid feature flag key");
    return this.db.$transaction(async tx => { const flag = await tx.featureFlag.upsert({ where: { key }, update: { enabled }, create: { key, enabled } }); await tx.auditLog.create({ data: { actorUserId, action: "FEATURE_FLAG_UPDATED", resourceType: "FeatureFlag", resourceId: flag.id, reason: enabled ? "Enabled" : "Disabled", metadata: { key } } }); return flag; });
  }
  async platformReport() {
    const overview = await this.overview();
    const rows = [["Section","Metric","Value"], ...Object.entries(overview.reviewQueues).map(([key,value]) => ["Review queues",key,value]), ...Object.entries(overview.platform).map(([key,value]) => ["Platform",key,value]), ...Object.entries(overview.finance).map(([key,value]) => ["Finance",key,value])];
    return rows.map(row => row.map(value => `"${String(value).replaceAll('"','""')}"`).join(",")).join("\n");
  }
  async overview() {
    const [
      driversPending,
      driversApproved,
      campaignsPending,
      campaignsActive,
      devicesOnline,
      devicesTotal,
      flaggedSessions,
      openFraudFlags,
      openTickets,
      qualifiedImpressions,
      earnings,
      spend,
    ] = await Promise.all([
      this.db.driverVerification.count({
        where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
      }),
      this.db.driverVerification.count({ where: { status: "APPROVED" } }),
      this.db.campaign.count({
        where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
      }),
      this.db.campaign.count({
        where: { status: { in: ["APPROVED", "SCHEDULED", "ACTIVE"] } },
      }),
      this.db.device.count({
        where: { status: { in: ["ONLINE", "PLAYING", "SYNCED"] } },
      }),
      this.db.device.count(),
      this.db.passengerRideSession.count({ where: { status: "FLAGGED" } }),
      this.db.fraudFlag.count({
        where: { status: { in: ["OPEN", "MONITORING"] } },
      }),
      this.db.supportTicket.count({
        where: { status: { notIn: ["RESOLVED", "CLOSED"] } },
      }),
      this.db.impression.count({ where: { qualified: true } }),
      this.db.driverEarningsLedger.aggregate({ _sum: { amountCents: true } }),
      this.db.advertiserSpendLedger.aggregate({ _sum: { amountCents: true } }),
    ]);
    return {
      generatedAt: new Date(),
      reviewQueues: {
        driversPending,
        campaignsPending,
        flaggedSessions,
        openFraudFlags,
        openTickets,
      },
      platform: {
        driversApproved,
        campaignsActive,
        devicesOnline,
        devicesTotal,
        deviceOnlineRate: devicesTotal ? devicesOnline / devicesTotal : 0,
        qualifiedImpressions,
      },
      finance: {
        driverEarningsCents: Number(earnings._sum.amountCents ?? 0n),
        advertiserSpendCents: Number(spend._sum.amountCents ?? 0n),
        currency: "USD",
      },
      metricsAreEstimates: true,
    };
  }
}

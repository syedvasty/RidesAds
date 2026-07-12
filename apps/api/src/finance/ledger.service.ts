import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

type LedgerRates={driverCentsPerQualifiedImpression:number;advertiserCentsPerQualifiedImpression:number};
const defaults:LedgerRates={driverCentsPerQualifiedImpression:15,advertiserCentsPerQualifiedImpression:25};

@Injectable()
export class LedgerService {
  constructor(private readonly db:PrismaService){}
  async postForSession(sessionId:string){
    const session=await this.db.passengerRideSession.findUnique({where:{id:sessionId},include:{workSession:true,impressions:{where:{qualified:true},include:{campaign:true}}}});
    if(!session||session.status!=='VERIFIED')return {posted:0,skipped:0};
    const setting=await this.db.systemSetting.findUnique({where:{key:'ledger.rates'}});const rates={...defaults,...(setting?.value as Partial<LedgerRates>|undefined)};let posted=0,skipped=0;
    for(const impression of session.impressions){const result=await this.db.$transaction(async tx=>{await tx.$queryRaw`SELECT "id" FROM "Campaign" WHERE "id" = ${impression.campaignId}::uuid FOR UPDATE`;const existing=await tx.advertiserSpendLedger.findUnique({where:{idempotencyKey:`spend:impression:${impression.id}`}});if(existing)return 'existing';const spent=await tx.advertiserSpendLedger.aggregate({where:{campaignId:impression.campaignId,type:'IMPRESSION_SPEND'},_sum:{amountCents:true}});const total=Number(spent._sum.amountCents??0n);if(total+rates.advertiserCentsPerQualifiedImpression>impression.campaign.budgetCents)return 'budget';await tx.advertiserSpendLedger.create({data:{advertiserId:impression.campaign.advertiserId,campaignId:impression.campaignId,impressionId:impression.id,referenceType:'QUALIFIED_IMPRESSION',referenceId:impression.id,amountCents:BigInt(rates.advertiserCentsPerQualifiedImpression),currency:'USD',type:'IMPRESSION_SPEND',idempotencyKey:`spend:impression:${impression.id}`}});await tx.driverEarningsLedger.create({data:{driverId:session.workSession.driverId,sessionId:session.id,impressionId:impression.id,referenceType:'QUALIFIED_IMPRESSION',referenceId:impression.id,amountCents:BigInt(rates.driverCentsPerQualifiedImpression),currency:'USD',status:'VERIFIED',type:'IMPRESSION_EARNING',idempotencyKey:`earning:impression:${impression.id}`}});return 'posted'});if(result==='posted')posted++;else if(result==='budget')skipped++;}
    return {posted,skipped};
  }
}

import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { IntegrationService } from '../integrations/integration.service';
import { PrismaService } from '../prisma.service';
import { ApprovePayoutDto, FinancialListQueryDto, FundWalletDto, PreparePayoutDto, RefundPaymentDto, ReverseEarningDto } from './operations.dto';

const money = <T extends { amountCents: bigint }>(item:T) => ({...item,amountCents:Number(item.amountCents)});
@Injectable()
export class FinancialOperationsService {
  constructor(private readonly db:PrismaService,private readonly integrations:IntegrationService){}

  async fund(userId:string,dto:FundWalletDto){
    const member=await this.db.advertiserMember.findFirst({where:{userId,role:{in:['OWNER','MANAGER']}},include:{advertiser:{include:{wallet:true}}}});
    if(!member?.advertiser.wallet)throw new NotFoundException('Advertiser wallet not found');
    const existing=await this.db.payment.findUnique({where:{idempotencyKey:dto.idempotencyKey}});
    if(existing){if(existing.advertiserId!==member.advertiserId||existing.amountCents!==BigInt(dto.amountCents))throw new ConflictException('Idempotency key was used for another operation');return money(existing)}
    const result=await this.integrations.payments().capture({amountCents:dto.amountCents,currency:'USD',idempotencyKey:dto.idempotencyKey});
    try{return money(await this.db.payment.create({data:{advertiserId:member.advertiserId,walletId:member.advertiser.wallet.id,provider:process.env.PAYMENT_PROVIDER??'mock',providerPaymentId:result.providerId,amountCents:BigInt(dto.amountCents),currency:'USD',status:result.status,type:'WALLET_FUNDING',idempotencyKey:dto.idempotencyKey}}))}
    catch(error){if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2002'){const replay=await this.db.payment.findUnique({where:{idempotencyKey:dto.idempotencyKey}});if(replay)return money(replay)}throw error}
  }

  async preparePayout(actorUserId:string,dto:PreparePayoutDto){
    const payout=await this.db.$transaction(async tx=>{
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`payout:${dto.driverId}`}))`;
      const existing=await tx.payout.findUnique({where:{idempotencyKey:dto.idempotencyKey}});
      if(existing){if(existing.driverId!==dto.driverId||existing.amountCents!==BigInt(dto.amountCents))throw new ConflictException('Idempotency key was used for another operation');return existing}
      if(!await tx.driverProfile.findUnique({where:{id:dto.driverId},select:{id:true}}))throw new NotFoundException('Driver not found');
      const available=await tx.driverEarningsLedger.aggregate({where:{driverId:dto.driverId,status:'AVAILABLE'},_sum:{amountCents:true}});
      const pending=await tx.payout.aggregate({where:{driverId:dto.driverId,status:{in:['PENDING_APPROVAL','APPROVAL_PROCESSING','PROCESSING','PENDING']}},_sum:{amountCents:true}});
      if(BigInt(dto.amountCents)>(available._sum.amountCents??0n)-(pending._sum.amountCents??0n))throw new BadRequestException('Payout exceeds available earnings');
      const created=await tx.payout.create({data:{driverId:dto.driverId,provider:process.env.PAYOUT_PROVIDER??'manual',amountCents:BigInt(dto.amountCents),currency:'USD',status:'PENDING_APPROVAL',idempotencyKey:dto.idempotencyKey}});
      await tx.auditLog.create({data:{actorUserId,action:'PAYOUT_PREPARED',resourceType:'Payout',resourceId:created.id,metadata:{amountCents:dto.amountCents}}});
      return created;
    },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    return money(payout);
  }

  async approvePayout(id:string,actorUserId:string,dto:ApprovePayoutDto){
    const staleBefore=new Date(Date.now()-5*60_000);
    const claimed=await this.db.payout.updateMany({where:{id,OR:[{status:'PENDING_APPROVAL'},{status:'APPROVAL_PROCESSING',updatedAt:{lt:staleBefore}}]},data:{status:'APPROVAL_PROCESSING',approvedByUserId:actorUserId,approvedAt:new Date(),failureReason:null}});
    if(!claimed.count){const current=await this.db.payout.findUnique({where:{id}});if(!current)throw new NotFoundException('Payout not found');if(current.providerPayoutId)return money(current);throw new ConflictException('Payout is already being processed')}
    const payout=await this.db.payout.findUniqueOrThrow({where:{id}});
    try{
      const result=await this.integrations.payouts().createPayout({amountCents:Number(payout.amountCents),currency:payout.currency,idempotencyKey:payout.idempotencyKey,destinationReference:`driver:${payout.driverId}`});
      const updated=await this.db.payout.update({where:{id},data:{status:result.status==='PENDING'?'PENDING':'PROCESSING',providerPayoutId:result.providerId}});
      await this.db.auditLog.create({data:{actorUserId,action:'PAYOUT_APPROVED',resourceType:'Payout',resourceId:id,reason:dto.reason}});
      return money(updated);
    }catch(error){await this.db.payout.update({where:{id},data:{status:'PENDING_APPROVAL',failureReason:error instanceof Error?error.message.slice(0,1000):'Provider error'}});throw error}
  }

  async refundPayment(id:string,actorUserId:string,dto:RefundPaymentDto){
    const original=await this.db.payment.findUnique({where:{id}});if(!original||original.type!=='WALLET_FUNDING'||original.status!=='SUCCEEDED')throw new NotFoundException('Refundable payment not found');
    const existing=await this.db.payment.findUnique({where:{idempotencyKey:dto.idempotencyKey}});if(existing){if(existing.type!=='REFUND'||existing.refundOfPaymentId!==id||existing.amountCents!==-BigInt(dto.amountCents))throw new ConflictException('Idempotency key was used for another operation');return money(existing)}
    const claim=await this.db.$transaction(async tx=>{await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`refund:${id}`}))`;const replay=await tx.payment.findUnique({where:{idempotencyKey:dto.idempotencyKey}});if(replay)return{reservation:replay,claimed:false};const refunded=await tx.payment.aggregate({where:{type:'REFUND',refundOfPaymentId:id,status:{in:['PROCESSING','SUCCEEDED']}},_sum:{amountCents:true}});if(BigInt(dto.amountCents)>original.amountCents+(refunded._sum.amountCents??0n))throw new BadRequestException('Refund exceeds captured amount');const reservation=await tx.payment.create({data:{advertiserId:original.advertiserId,walletId:original.walletId,provider:original.provider,amountCents:-BigInt(dto.amountCents),currency:original.currency,status:'PROCESSING',type:'REFUND',idempotencyKey:dto.idempotencyKey,refundOfPaymentId:id}});return{reservation,claimed:true}},{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    const {reservation}=claim;if(reservation.type!=='REFUND'||reservation.refundOfPaymentId!==id||reservation.amountCents!==-BigInt(dto.amountCents))throw new ConflictException('Idempotency key was used for another operation');if(!claim.claimed)return money(reservation);
    try{const result=await this.integrations.payments().refund({amountCents:dto.amountCents,currency:original.currency,idempotencyKey:dto.idempotencyKey});const refund=await this.db.$transaction(async tx=>{const updated=await tx.payment.update({where:{id:reservation.id},data:{status:result.status,providerPaymentId:result.providerId}});await tx.auditLog.create({data:{actorUserId,action:'PAYMENT_REFUNDED',resourceType:'Payment',resourceId:updated.id,reason:dto.reason,metadata:{originalPaymentId:id,providerRefundId:result.providerId}}});return updated});return money(refund)}catch(error){await this.db.payment.update({where:{id:reservation.id},data:{status:'FAILED',failureReason:error instanceof Error?error.message.slice(0,1000):'Provider error'}});throw error}
  }

  async reverseEarning(id:string,actorUserId:string,dto:ReverseEarningDto){
    const reversed=await this.db.$transaction(async tx=>{await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`earning:${id}`}))`;const replay=await tx.driverEarningsLedger.findUnique({where:{idempotencyKey:dto.idempotencyKey}});if(replay){if(replay.referenceType!=='EARNING_REVERSAL'||replay.referenceId!==id)throw new ConflictException('Idempotency key was used for another operation');return replay}const original=await tx.driverEarningsLedger.findUnique({where:{id}});if(!original)throw new NotFoundException('Earning not found');if(!['AVAILABLE','VERIFIED','WITHHELD'].includes(original.status))throw new BadRequestException('Only unpaid earnings can be reversed');await tx.driverEarningsLedger.update({where:{id},data:{status:'REVERSED'}});const entry=await tx.driverEarningsLedger.create({data:{driverId:original.driverId,sessionId:original.sessionId,impressionId:original.impressionId,referenceType:'EARNING_REVERSAL',referenceId:original.id,amountCents:-original.amountCents,currency:original.currency,status:'REVERSED',type:'REVERSAL',idempotencyKey:dto.idempotencyKey}});await tx.auditLog.create({data:{actorUserId,action:'EARNING_REVERSED',resourceType:'DriverEarningsLedger',resourceId:id,reason:dto.reason,metadata:{reversalEntryId:entry.id}}});return entry},{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});return money(reversed);
  }

  async reconcilePayouts(actorUserId:string){const candidates=await this.db.payout.findMany({where:{providerPayoutId:{not:null},status:{in:['PENDING','PROCESSING']}},take:500,orderBy:{updatedAt:'asc'}});let updated=0;for(const payout of candidates){const result=await this.integrations.payouts().reconcile(payout.providerPayoutId!);const providerStatus=String(result.status);const status=providerStatus==='SUCCEEDED'?'PAID':providerStatus==='FAILED'?'FAILED':providerStatus;await this.db.payout.update({where:{id:payout.id},data:{status,processedAt:status==='PAID'?new Date():null}});updated++}await this.db.auditLog.create({data:{actorUserId,action:'PAYOUT_RECONCILIATION_COMPLETED',resourceType:'Payout',metadata:{examined:candidates.length,updated}}});return{examined:candidates.length,updated}}
  async listPayouts(query:FinancialListQueryDto){const items=await this.db.payout.findMany({where:{...(query.status?{status:query.status}:{}),...(query.search?{driver:{user:{email:{contains:query.search,mode:'insensitive'}}}}:{})},include:{driver:{include:{user:{select:{email:true}}}}},orderBy:[{createdAt:query.sort},{id:query.sort}],take:query.limit+1,...(query.cursor?{cursor:{id:query.cursor},skip:1}:{})});const hasMore=items.length>query.limit;const page=items.slice(0,query.limit).map(money);return{items:page,nextCursor:hasMore?page.at(-1)?.id:null};}
  async listPayments(query:FinancialListQueryDto){const items=await this.db.payment.findMany({where:{...(query.status?{status:query.status}:{}),...(query.search?{OR:[{providerPaymentId:{contains:query.search,mode:'insensitive'}},{advertiser:{name:{contains:query.search,mode:'insensitive'}}}]}:{})},include:{advertiser:{select:{name:true}}},orderBy:[{createdAt:query.sort},{id:query.sort}],take:query.limit+1,...(query.cursor?{cursor:{id:query.cursor},skip:1}:{})});const hasMore=items.length>query.limit;return{items:items.slice(0,query.limit).map(money),nextCursor:hasMore?items[query.limit-1]?.id:null};}
  async listEarnings(query:FinancialListQueryDto){const items=await this.db.driverEarningsLedger.findMany({where:{...(query.status?{status:query.status as never}:{}),...(query.search?{driver:{user:{email:{contains:query.search,mode:'insensitive'}}}}:{})},include:{driver:{include:{user:{select:{email:true}}}}},orderBy:[{createdAt:query.sort},{id:query.sort}],take:query.limit+1,...(query.cursor?{cursor:{id:query.cursor},skip:1}:{})});const hasMore=items.length>query.limit;return{items:items.slice(0,query.limit).map(money),nextCursor:hasMore?items[query.limit-1]?.id:null};}
}

import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { EmailService } from '../email/email.service';
import { PrismaService } from '../prisma.service';
import { LogPushProvider } from './providers';

@Injectable()
export class NotificationService {
  constructor(private readonly db: PrismaService, private readonly email: EmailService, private readonly push: LogPushProvider) {}
  async notify(userId:string,type:string,payload:Record<string,unknown>,channels:string[]=['IN_APP']) {
    const created=[]; const user = channels.includes('EMAIL') ? await this.db.user.findUnique({ where: { id: userId }, select: { email: true } }) : null;
    for(const channel of channels){const notification=await this.db.notification.create({data:{userId,type,channel,payload:payload as Prisma.InputJsonValue,status:channel==='IN_APP'?'DELIVERED':'PENDING',deliveredAt:channel==='IN_APP'?new Date():null}});if(channel!=='IN_APP'){try{const result=channel==='EMAIL'?await this.email.send({email:user?.email??'',type,payload}):await this.push.send({userId,type,payload});created.push(await this.db.notification.update({where:{id:notification.id},data:{status:'DELIVERED',providerMessageId:result.messageId,deliveredAt:new Date()}}));continue}catch(error){created.push(await this.db.notification.update({where:{id:notification.id},data:{status:'FAILED',failureReason:error instanceof Error?error.message:'Unknown provider error'}}));continue}}created.push(notification)}return created
  }
  mine(userId:string){return this.db.notification.findMany({where:{userId},orderBy:{createdAt:'desc'},take:100})}
  async read(userId:string,id:string){return this.db.notification.updateMany({where:{id,userId},data:{readAt:new Date()}})}
}

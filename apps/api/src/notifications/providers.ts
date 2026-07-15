import { Injectable,Logger } from '@nestjs/common';
export interface NotificationProvider{send(input:{userId:string;type:string;payload:Record<string,unknown>}):Promise<{messageId:string}>}
@Injectable()export class LogPushProvider implements NotificationProvider{private readonly logger=new Logger('LocalPushProvider');async send(input:{userId:string;type:string;payload:Record<string,unknown>}){const messageId=`local-push-${Date.now()}`;this.logger.log(JSON.stringify({messageId,...input}));return {messageId}}}

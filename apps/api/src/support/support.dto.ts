import { IsIn,IsInt,IsOptional,IsString,IsUUID,Length,Max,Min } from 'class-validator';
export class CreateTicketDto{@IsIn(['ACCOUNT','VERIFICATION','DEVICE','CAMPAIGN','BILLING','PAYOUT','TECHNICAL','OTHER'])category!:string;@IsString()@Length(3,160)subject!:string;@IsString()@Length(3,5000)message!:string}
export class AddMessageDto{@IsString()@Length(1,5000)body!:string}
export class AdminTicketUpdateDto{@IsOptional()@IsIn(['LOW','NORMAL','HIGH','URGENT'])priority?:string;@IsOptional()@IsIn(['OPEN','IN_PROGRESS','WAITING_ON_USER','RESOLVED','CLOSED'])status?:string;@IsOptional()@IsUUID()assignedToUserId?:string}
export class AddAttachmentDto{@IsOptional()@IsUUID()messageId?:string;@IsString()@Length(1,160)fileName!:string;@IsIn(['image/jpeg','image/png','application/pdf','text/plain'])mimeType!:string;@IsInt()@Min(1)@Max(10_000_000)sizeBytes!:number}

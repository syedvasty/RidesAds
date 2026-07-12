import { IsDateString, IsInt, IsOptional, IsString, IsUUID, IsUrl, Length, Max, Min } from 'class-validator';
export class CreateOfferDto { @IsUUID() campaignId!:string;@IsString()@Length(2,140)title!:string;@IsUrl({require_protocol:true})destinationUrl!:string;@IsOptional()@IsString()@Length(3,2000)terms?:string;@IsOptional()@IsDateString()startsAt?:string;@IsOptional()@IsDateString()endsAt?:string;@IsOptional()@IsInt()@Min(1)@Max(1000000)redemptionLimit?:number; }
export class CreateCouponDto { @IsOptional()@IsString()@Length(3,40)code?:string;@IsOptional()@IsInt()@Min(1)@Max(1000000)maxUses?:number;@IsOptional()@IsDateString()expiresAt?:string; }
export class RedeemOfferDto { @IsOptional()@IsString()@Length(3,40)couponCode?:string;@IsUUID()idempotencyKey!:string; }

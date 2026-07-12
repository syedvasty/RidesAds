import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsObject, IsOptional, IsString, IsUrl, IsUUID, Length, Max, Min } from 'class-validator';

export class CreateCampaignDto {
  @IsString() @Length(2, 140) name!: string;
  @IsInt() @Min(1000) @Max(100_000_000) budgetCents!: number;
  @IsOptional() @IsDateString() startsAt?: string;
  @IsOptional() @IsDateString() endsAt?: string;
  @IsOptional() @IsInt() @Min(0) @Max(1000) priority?: number;
}
export class UpdateCampaignDto extends CreateCampaignDto {}
export class AddTargetingRuleDto {
  @IsIn(['COUNTRY','STATE','CITY','ZIP','RADIUS','GEOFENCE','SCHEDULE','DEVICE_TYPE','DRIVER_ELIGIBILITY']) type!: string;
  @IsObject() config!: Record<string, string | number | boolean | string[]>;
}
export class CreateCreativeDto {
  @IsString() @Length(2, 140) name!: string;
  @IsIn(['STATIC_IMAGE','SHORT_VIDEO','QR_OFFER','SPONSORED_RECOMMENDATION','INFORMATIONAL_CARD']) format!: string;
  @IsOptional() @IsIn(['image/jpeg','image/png','image/webp','video/mp4']) mimeType?: string;
  @IsOptional() @IsInt() @Min(1) @Max(50_000_000) sizeBytes?: number;
  @IsOptional() @IsInt() @Min(1) @Max(10000) width?: number;
  @IsOptional() @IsInt() @Min(1) @Max(10000) height?: number;
  @IsOptional() @IsInt() @Min(1) @Max(30) durationSeconds?: number;
  @IsOptional() @IsUrl({ require_protocol: true }) destinationUrl?: string;
}
export class AttachCreativeDto { @IsUUID() creativeId!: string; }

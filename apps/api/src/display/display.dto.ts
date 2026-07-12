import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsNumber, IsObject, IsOptional, IsString, IsUUID, Max, Min, ValidateNested } from 'class-validator';
export class DisplayLocationDto { @Type(() => Number) @IsNumber() @Min(-90) @Max(90) latitude!: number; @Type(() => Number) @IsNumber() @Min(-180) @Max(180) longitude!: number; @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(10000) accuracyMeters?: number; }
export class HeartbeatDto {
  @IsBoolean() foreground!: boolean; @IsBoolean() screenActive!: boolean; @IsBoolean() charging!: boolean; @IsBoolean() isPlaying!: boolean;
  @IsInt() @Min(0) @Max(100) batteryPercent!: number;
  @IsIn(['OFFLINE','WIFI','CELLULAR','ETHERNET','OTHER']) network!: string;
  @IsBoolean() gpsEnabled!: boolean; @IsBoolean() locationPermission!: boolean;
  @IsString() appVersion!: string;
  @IsOptional() @ValidateNested() @Type(() => DisplayLocationDto) location?: DisplayLocationDto;
  @IsOptional() @IsObject() integrity?: Record<string, string | number | boolean>;
}
export class ManifestQueryDto extends DisplayLocationDto { @IsOptional() @IsString() knownVersion?: string; }
export class TelemetryItemDto {
  @IsUUID() idempotencyKey!: string;
  @IsIn(['CONTENT_REQUESTED','CONTENT_DELIVERED','PLAYBACK_STARTED','PLAYBACK_COMPLETED','PLAYBACK_FAILED','PARTIAL_PLAYBACK','QR_DISPLAYED','SCREEN_STATE','APP_STATE','CACHE_RESULT']) type!: string;
  @IsDateString() occurredAt!: string;
  @IsOptional() @IsUUID() rideSessionId?: string;
  @IsObject() payload!: Record<string, string | number | boolean | null>;
}
export class TelemetryBatchDto { @IsArray() @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => TelemetryItemDto) events!: TelemetryItemDto[]; }

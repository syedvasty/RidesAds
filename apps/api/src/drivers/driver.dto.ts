import { Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsIn, IsInt, IsOptional, IsPhoneNumber, IsString, IsUrl, Length, Max, Min, ValidateNested } from 'class-validator';

export class VehicleDto {
  @IsString() @Length(2, 60) make!: string;
  @IsString() @Length(1, 60) model!: string;
  @IsInt() @Min(1990) @Max(2100) year!: number;
  @IsString() @Length(2, 30) color!: string;
  @IsString() @Length(2, 20) licensePlate!: string;
  @IsString() @Length(2, 2) state!: string;
}
export class UpdateDriverProfileDto {
  @IsString() @Length(1, 80) legalFirstName!: string;
  @IsString() @Length(1, 80) legalLastName!: string;
  @IsPhoneNumber('US') phone!: string;
  @IsIn(['UBER','LYFT','OTHER']) ridesharePlatform!: string;
  @IsOptional() @IsString() profilePhotoKey?: string;
  @IsBoolean() agreementAccepted!: boolean;
  @ValidateNested() @Type(() => VehicleDto) vehicle!: VehicleDto;
}
export class AddDriverDocumentDto {
  @IsIn(['DRIVER_LICENSE','VEHICLE_REGISTRATION','INSURANCE','RIDESHARE_PROFILE']) type!: string;
  @IsString() @Length(1, 150) fileName!: string;
  @IsIn(['image/jpeg','image/png','application/pdf']) mimeType!: string;
  @IsInt() @Min(1) @Max(15_000_000) sizeBytes!: number;
}

import { IsIn, IsOptional, IsString, IsUUID, Length } from 'class-validator';
export class RegisterDeviceDto {
  @IsString() @Length(12, 200) installId!: string;
  @IsIn(['DISPLAY_PHONE','DISPLAY_TABLET']) type!: string;
  @IsString() @Length(1, 80) name!: string;
  @IsOptional() @IsString() @Length(32, 5000) publicKey?: string;
}
export class CreatePairingDto { @IsUUID() deviceId!: string; }
export class ClaimPairingDto {
  @IsString() @Length(6, 6) code!: string;
  @IsString() @Length(32, 500) token!: string;
}

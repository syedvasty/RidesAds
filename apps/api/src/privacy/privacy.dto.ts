import { IsIn, IsOptional, IsString, IsUUID, Length } from 'class-validator';
export class RecordConsentDto { @IsIn(['TERMS','PRIVACY','DRIVER_AGREEMENT','MARKETING']) policy!:string; @IsString() @Length(1,40) version!:string; }
export class CreateLegalHoldDto { @IsOptional() @IsUUID() userId?:string; @IsOptional() @IsString() @Length(2,80) resourceType?:string; @IsOptional() @IsString() @Length(1,160) resourceId?:string; @IsString() @Length(10,1000) reason!:string; }

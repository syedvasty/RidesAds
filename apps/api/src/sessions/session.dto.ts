import { IsIn, IsOptional, IsString, IsUUID, Length } from 'class-validator';
export class StartPassengerSessionDto { @IsUUID() displayDeviceId!: string; }
export class ReviewSessionDto { @IsString() @Length(3,1000) reason!: string; @IsOptional() @IsIn(['VERIFIED','REJECTED']) decision?: 'VERIFIED'|'REJECTED'; }

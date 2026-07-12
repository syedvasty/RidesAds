import { IsEmail, IsIn, IsOptional, IsString, IsUrl, Length } from 'class-validator';
export class UpsertAdvertiserDto {
  @IsString() @Length(2, 120) name!: string;
  @IsOptional() @IsString() @Length(2, 160) legalName?: string;
  @IsOptional() @IsUrl({ require_protocol: true }) website?: string;
}
export class AddAdvertiserMemberDto {
  @IsEmail() email!: string;
  @IsIn(['MANAGER','ANALYST']) role!: 'MANAGER'|'ANALYST';
}

import { IsIn, IsOptional, IsString, Length } from 'class-validator';
export class ReviewCampaignDto {
  @IsIn(['UNDER_REVIEW','APPROVED','REJECTED']) status!: 'UNDER_REVIEW'|'APPROVED'|'REJECTED';
  @IsOptional() @IsString() @Length(3, 1000) reason?: string;
}
export class ReviewCreativeDto {
  @IsIn(['APPROVED','REJECTED']) status!: 'APPROVED'|'REJECTED';
  @IsOptional() @IsString() @Length(3, 1000) reason?: string;
}

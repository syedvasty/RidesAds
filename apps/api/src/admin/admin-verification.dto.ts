import { IsIn, IsOptional, IsString, Length } from 'class-validator';
export class ReviewVerificationDto {
  @IsIn(['UNDER_REVIEW','ADDITIONAL_INFO_REQUIRED','APPROVED','REJECTED','SUSPENDED']) status!: 'UNDER_REVIEW'|'ADDITIONAL_INFO_REQUIRED'|'APPROVED'|'REJECTED'|'SUSPENDED';
  @IsOptional() @IsString() @Length(3, 1000) reason?: string;
}

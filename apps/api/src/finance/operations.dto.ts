import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Max, Min } from 'class-validator';

export class FinancialListQueryDto {
  @IsOptional() @IsUUID() cursor?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 25;
  @IsOptional() @IsString() @Length(1, 40) status?: string;
  @IsOptional() @IsString() @Length(1, 120) search?: string;
  @IsOptional() @IsIn(['asc','desc']) sort: 'asc'|'desc' = 'desc';
}

export class FundWalletDto {
  @IsInt() @Min(100) @Max(100_000_000) amountCents!: number;
  @IsUUID() idempotencyKey!: string;
}
export class PreparePayoutDto {
  @IsUUID() driverId!: string;
  @IsInt() @Min(100) @Max(10_000_000) amountCents!: number;
  @IsUUID() idempotencyKey!: string;
}
export class ApprovePayoutDto { @IsString() @Length(3, 1000) reason!: string; }
export class RefundPaymentDto {
  @IsInt() @Min(1) @Max(100_000_000) amountCents!: number;
  @IsUUID() idempotencyKey!: string;
  @IsString() @Length(3, 1000) reason!: string;
}
export class ReverseEarningDto {
  @IsUUID() idempotencyKey!: string;
  @IsString() @Length(3, 1000) reason!: string;
}

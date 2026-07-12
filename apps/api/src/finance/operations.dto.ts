import { IsInt,IsString,IsUUID,Length,Max,Min } from 'class-validator';
export class FundWalletDto{@IsInt()@Min(100)@Max(100_000_000)amountCents!:number;@IsUUID()idempotencyKey!:string}
export class PreparePayoutDto{@IsUUID()driverId!:string;@IsInt()@Min(100)@Max(10_000_000)amountCents!:number;@IsUUID()idempotencyKey!:string}
export class ApprovePayoutDto{@IsString()@Length(3,1000)reason!:string}

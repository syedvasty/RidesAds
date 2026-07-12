import { IsBoolean,IsIn,IsNumber,IsObject,IsOptional,IsString,Length,Max,Min } from 'class-validator';
export class UpdateFraudRuleDto{@IsBoolean()enabled!:boolean;@IsNumber()@Min(0)@Max(100)weight!:number;@IsOptional()@IsObject()config?:Record<string,unknown>;@IsString()@Length(3,1000)reason!:string}
export class ReviewFraudFlagDto{@IsIn(['CONFIRMED','DISMISSED','MONITORING'])status!:'CONFIRMED'|'DISMISSED'|'MONITORING';@IsString()@Length(3,1000)reason!:string}

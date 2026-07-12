import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty() @IsEmail() email!: string;
  @ApiProperty({ minLength: 12 }) @IsString() @MinLength(12) password!: string;
  @ApiProperty({ enum: ['DRIVER', 'ADVERTISER'] }) @IsIn(['DRIVER','ADVERTISER']) accountType!: 'DRIVER'|'ADVERTISER';
}
export class LoginDto {
  @ApiProperty() @IsEmail() email!: string;
  @ApiProperty() @IsString() password!: string;
}
export class RefreshDto {
  @ApiProperty() @IsString() refreshToken!: string;
}
export class EmailDto { @ApiProperty() @IsEmail() email!: string; }
export class VerifyEmailDto { @ApiProperty() @IsString() token!: string; }
export class ResetPasswordDto {
  @ApiProperty() @IsString() token!: string;
  @ApiProperty({ minLength: 12 }) @IsString() @MinLength(12) password!: string;
}

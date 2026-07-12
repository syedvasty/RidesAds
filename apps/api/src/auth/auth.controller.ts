import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { EmailDto, LoginDto, RefreshDto, RegisterDto, ResetPasswordDto, VerifyEmailDto } from './dto';

@ApiTags('authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post('register') register(@Body() dto: RegisterDto) { return this.auth.register(dto); }
  @Post('login') @HttpCode(200) login(@Body() dto: LoginDto) { return this.auth.login(dto); }
  @Post('refresh') @HttpCode(200) refresh(@Body() dto: RefreshDto) { return this.auth.refresh(dto.refreshToken); }
  @Post('logout') @HttpCode(204) logout(@Body() dto: RefreshDto) { return this.auth.logout(dto.refreshToken); }
  @Post('email-verification/request') @HttpCode(202) requestVerification(@Body() dto: EmailDto) { return this.auth.requestEmailVerification(dto.email); }
  @Post('email-verification/confirm') @HttpCode(204) verifyEmail(@Body() dto: VerifyEmailDto) { return this.auth.verifyEmail(dto.token); }
  @Post('password-reset/request') @HttpCode(202) requestReset(@Body() dto: EmailDto) { return this.auth.requestPasswordReset(dto.email); }
  @Post('password-reset/confirm') @HttpCode(204) resetPassword(@Body() dto: ResetPasswordDto) { return this.auth.resetPassword(dto.token, dto.password); }
}

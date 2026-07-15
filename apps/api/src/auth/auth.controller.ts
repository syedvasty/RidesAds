import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from './auth.types';
import { CurrentUser } from './current-user.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';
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
  @Get('sessions') @ApiBearerAuth() @UseGuards(JwtAuthGuard) sessions(@CurrentUser() user: AuthenticatedUser) { return this.auth.sessions(user.id); }
  @Delete('sessions/:id') @HttpCode(204) @ApiBearerAuth() @UseGuards(JwtAuthGuard) revokeSession(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) { return this.auth.revokeSession(user.id, id); }
  @Delete('sessions') @HttpCode(204) @ApiBearerAuth() @UseGuards(JwtAuthGuard) revokeAll(@CurrentUser() user: AuthenticatedUser) { return this.auth.revokeAllSessions(user.id); }
  @Post('email-verification/request') @HttpCode(202) requestVerification(@Body() dto: EmailDto) { return this.auth.requestEmailVerification(dto.email); }
  @Post('email-verification/confirm') @HttpCode(204) verifyEmail(@Body() dto: VerifyEmailDto) { return this.auth.verifyEmail(dto.token); }
  @Post('password-reset/request') @HttpCode(202) requestReset(@Body() dto: EmailDto) { return this.auth.requestPasswordReset(dto.email); }
  @Post('password-reset/confirm') @HttpCode(204) resetPassword(@Body() dto: ResetPasswordDto) { return this.auth.resetPassword(dto.token, dto.password); }
}

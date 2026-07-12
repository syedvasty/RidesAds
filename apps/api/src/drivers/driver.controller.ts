import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import type { AuthenticatedUser } from '../auth/auth.types';
import { AddDriverDocumentDto, UpdateDriverProfileDto } from './driver.dto';
import { DriverService } from './driver.service';

@ApiTags('driver onboarding') @ApiBearerAuth() @Controller('drivers/me') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('DRIVER')
export class DriverController {
  constructor(private readonly drivers: DriverService) {}
  @Get() getMe(@CurrentUser() user: AuthenticatedUser) { return this.drivers.getMe(user.id); }
  @Put() updateMe(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateDriverProfileDto) { return this.drivers.updateMe(user.id, dto); }
  @Post('documents') addDocument(@CurrentUser() user: AuthenticatedUser, @Body() dto: AddDriverDocumentDto) { return this.drivers.addDocument(user.id, dto); }
  @Post('verification/submit') submit(@CurrentUser() user: AuthenticatedUser) { return this.drivers.submit(user.id); }
}

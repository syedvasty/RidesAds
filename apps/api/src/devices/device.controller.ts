import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ClaimPairingDto, CreatePairingDto, RegisterDeviceDto } from './device.dto';
import { DeviceService } from './device.service';

@ApiTags('display devices') @Controller('devices')
export class DeviceController {
  constructor(private readonly devices: DeviceService) {}
  @Post('register') register(@Body() dto: RegisterDeviceDto) { return this.devices.register(dto); }
  @Post('pairings/claim') claim(@Body() dto: ClaimPairingDto) { return this.devices.claim(dto); }
  @Get('mine') @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('DRIVER') mine(@CurrentUser() user: AuthenticatedUser) { return this.devices.listForDriver(user.id); }
  @Post('pairings') @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('DRIVER') createPairing(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreatePairingDto) { return this.devices.createPairing(user.id, dto); }
  @Delete(':id/pairing') @HttpCode(204) @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('DRIVER') revoke(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) { return this.devices.revoke(user.id, id); }
}

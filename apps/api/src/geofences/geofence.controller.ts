import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateGeofenceDto } from './geofence.dto';
import { GeofenceService } from './geofence.service';

@ApiTags('geofences') @ApiBearerAuth() @Controller('geofences') @UseGuards(JwtAuthGuard, RolesGuard)
export class GeofenceController {
  constructor(private readonly geofences: GeofenceService) {}
  @Get() list() { return this.geofences.list(); }
  @Post() @Roles('ADMIN','SUPER_ADMIN') create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateGeofenceDto) { return this.geofences.create(user.id, dto); }
}

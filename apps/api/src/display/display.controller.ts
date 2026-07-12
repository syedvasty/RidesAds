import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { CurrentDevice } from '../devices/current-device.decorator';
import { DeviceAuthGuard, type AuthenticatedDevice } from '../devices/device-auth.guard';
import { DisplayService } from './display.service';
import { HeartbeatDto, ManifestQueryDto, TelemetryBatchDto } from './display.dto';

@ApiTags('passenger display') @ApiSecurity('device-token') @Controller('display') @UseGuards(DeviceAuthGuard)
export class DisplayController {
  constructor(private readonly displays: DisplayService) {}
  @Post('heartbeat') heartbeat(@CurrentDevice() device: AuthenticatedDevice, @Body() dto: HeartbeatDto) { return this.displays.heartbeat(device, dto); }
  @Get('manifest') manifest(@CurrentDevice() device: AuthenticatedDevice, @Query() query: ManifestQueryDto) { return this.displays.manifest(device, query); }
  @Post('telemetry/batch') telemetry(@CurrentDevice() device: AuthenticatedDevice, @Body() dto: TelemetryBatchDto) { return this.displays.telemetry(device, dto); }
}

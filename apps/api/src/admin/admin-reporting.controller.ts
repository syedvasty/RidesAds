import { Body, Controller, Delete, Get, Header, HttpCode, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Max, Min } from 'class-validator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AdminReportingService } from './admin-reporting.service';

class UpdateFeatureFlagDto { @IsBoolean() enabled!: boolean; }
class AdminListQueryDto {
  @IsOptional() @IsUUID() cursor?: string;
  @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100) limit=25;
  @IsOptional() @IsString() @Length(1,120) search?:string;
  @IsOptional() @IsString() @Length(1,40) status?:string;
  @IsOptional() @IsIn(['asc','desc']) sort:'asc'|'desc'='desc';
}

@ApiTags('admin reporting') @ApiBearerAuth() @Controller('admin/reports') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADMIN','SUPER_ADMIN','SUPPORT_AGENT')
export class AdminReportingController {
  constructor(private readonly reports: AdminReportingService) {}
  @Get('overview') overview() { return this.reports.overview(); }
  @Get('audit-logs') audit(@Query() query:AdminListQueryDto) { return this.reports.auditLogs(query); }
  @Get('devices') devices(@Query() query:AdminListQueryDto) { return this.reports.devices(query); }
  @Delete('devices/:id/revoke') @HttpCode(204) @Roles('ADMIN','SUPER_ADMIN') revokeDevice(@Param('id') id:string,@CurrentUser() user:AuthenticatedUser){return this.reports.revokeDevice(id,user.id);}
  @Get('advertisers') advertisers(@Query() query:AdminListQueryDto) { return this.reports.advertisers(query); }
  @Get('feature-flags') flags() { return this.reports.featureFlags(); }
  @Patch('feature-flags/:key') @Roles('ADMIN','SUPER_ADMIN') flag(@Param('key') key: string, @Body() dto: UpdateFeatureFlagDto, @CurrentUser() user: AuthenticatedUser) { return this.reports.updateFeatureFlag(key, dto.enabled, user.id); }
  @Get('platform.csv') @Header('content-type','text/csv; charset=utf-8') @Header('content-disposition','attachment; filename="ridesads-platform-report.csv"') report() { return this.reports.platformReport(); }
}

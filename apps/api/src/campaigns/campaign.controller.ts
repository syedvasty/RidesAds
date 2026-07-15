import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AddTargetingRuleDto, AttachCreativeDto, CreateCampaignDto, CreateCreativeDto, UpdateCampaignDto } from './campaign.dto';
import { CampaignService } from './campaign.service';

@ApiTags('campaigns') @ApiBearerAuth() @Controller('campaigns') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADVERTISER','ADVERTISER_MEMBER')
export class CampaignController {
  constructor(private readonly campaigns: CampaignService) {}
  @Get() list(@CurrentUser() user: AuthenticatedUser) { return this.campaigns.list(user.id); }
  @Post() create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateCampaignDto) { return this.campaigns.create(user.id, dto); }
  @Put(':id') update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCampaignDto) { return this.campaigns.update(user.id, id, dto); }
  @Post(':id/duplicate') duplicate(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) { return this.campaigns.duplicate(user.id, id); }
  @Post('creatives') createCreative(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateCreativeDto) { return this.campaigns.createCreative(user.id, dto); }
  @Post('creatives/:id/upload-complete') completeCreative(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) { return this.campaigns.completeCreativeUpload(user.id, id); }
  @Post(':id/creatives') attach(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AttachCreativeDto) { return this.campaigns.attachCreative(user.id, id, dto); }
  @Post(':id/targeting') target(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AddTargetingRuleDto) { return this.campaigns.addTargeting(user.id, id, dto); }
  @Post(':id/submit') submit(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) { return this.campaigns.submit(user.id, id); }
}

import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ReviewCampaignDto, ReviewCreativeDto } from './admin-campaign.dto';
import { AdminCampaignService } from './admin-campaign.service';

@ApiTags('admin campaign review') @ApiBearerAuth() @Controller('admin') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADMIN','SUPER_ADMIN')
export class AdminCampaignController {
  constructor(private readonly reviews: AdminCampaignService) {}
  @Get('campaigns') queue() { return this.reviews.queue(); }
  @Post('campaigns/:id/review') campaign(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser, @Body() dto: ReviewCampaignDto) { return this.reviews.reviewCampaign(id, user.id, dto); }
  @Post('creatives/:id/review') creative(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser, @Body() dto: ReviewCreativeDto) { return this.reviews.reviewCreative(id, user.id, dto); }
}

import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AddAdvertiserMemberDto, UpsertAdvertiserDto } from './advertiser.dto';
import { AdvertiserService } from './advertiser.service';

@ApiTags('advertisers') @ApiBearerAuth() @Controller('advertisers/me') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADVERTISER','ADVERTISER_MEMBER')
export class AdvertiserController {
  constructor(private readonly advertisers: AdvertiserService) {}
  @Get() mine(@CurrentUser() user: AuthenticatedUser) { return this.advertisers.mine(user.id); }
  @Put() upsert(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpsertAdvertiserDto) { return this.advertisers.upsertMine(user.id, dto); }
  @Post('members') addMember(@CurrentUser() user: AuthenticatedUser, @Body() dto: AddAdvertiserMemberDto) { return this.advertisers.addMember(user.id, dto); }
}

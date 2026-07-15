import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateCouponDto, CreateOfferDto, RedeemOfferDto } from './offer.dto';
import { OfferService } from './offer.service';

@ApiTags('offers') @Controller()
export class OfferController {
  constructor(private readonly offers: OfferService) {}
  @Get('offers') @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADVERTISER','ADVERTISER_MEMBER') list(@CurrentUser() user: AuthenticatedUser) { return this.offers.list(user.id); }
  @Post('offers') @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADVERTISER','ADVERTISER_MEMBER') create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateOfferDto) { return this.offers.create(user.id, dto); }
  @Post('offers/:id/coupons') @ApiBearerAuth() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADVERTISER','ADVERTISER_MEMBER') coupon(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: CreateCouponDto) { return this.offers.coupon(user.id, id, dto); }
  @Get('q/:code') landing(@Param('code') code: string) { return this.offers.landing(code); }
  @Post('q/:code/scan') scan(@Param('code') code: string) { return this.offers.scan(code); }
  @Post('q/:code/redeem') redeem(@Param('code') code: string, @Body() dto: RedeemOfferDto) { return this.offers.redeem(code, dto); }
}

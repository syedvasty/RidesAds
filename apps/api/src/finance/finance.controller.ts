import { Controller, Get, Header, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { FinanceService } from './finance.service';

@ApiTags('finance and analytics') @ApiBearerAuth() @Controller('finance') @UseGuards(JwtAuthGuard, RolesGuard)
export class FinanceController {
  constructor(private readonly finance: FinanceService) {}
  @Get('driver/earnings') @Roles('DRIVER') driver(@CurrentUser() user: AuthenticatedUser) { return this.finance.driverSummary(user.id); }
  @Get('advertiser/analytics') @Roles('ADVERTISER','ADVERTISER_MEMBER') advertiser(@CurrentUser() user: AuthenticatedUser) { return this.finance.advertiserAnalytics(user.id); }
  @Get('advertiser/billing') @Roles('ADVERTISER','ADVERTISER_MEMBER') billing(@CurrentUser() user: AuthenticatedUser) { return this.finance.advertiserBilling(user.id); }
  @Get('advertiser/report.csv') @Roles('ADVERTISER','ADVERTISER_MEMBER') @Header('content-type','text/csv; charset=utf-8') @Header('content-disposition','attachment; filename="ridesads-campaign-report.csv"') report(@CurrentUser() user: AuthenticatedUser) { return this.finance.advertiserReport(user.id); }
}

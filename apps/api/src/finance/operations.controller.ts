import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ApprovePayoutDto, FinancialListQueryDto, FundWalletDto, PreparePayoutDto, RefundPaymentDto, ReverseEarningDto } from './operations.dto';
import { FinancialOperationsService } from './operations.service';

@ApiTags('financial operations')
@ApiBearerAuth()
@Controller('financial-operations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OperationsController {
  constructor(private readonly operations: FinancialOperationsService) {}
  @Post('wallet/fund') @Roles('ADVERTISER','ADVERTISER_MEMBER') fund(@CurrentUser() user:AuthenticatedUser,@Body() dto:FundWalletDto){return this.operations.fund(user.id,dto)}
  @Get('admin/payouts') @Roles('ADMIN','SUPER_ADMIN') payouts(@Query() query:FinancialListQueryDto){return this.operations.listPayouts(query)}
  @Get('admin/payments') @Roles('ADMIN','SUPER_ADMIN') payments(@Query() query:FinancialListQueryDto){return this.operations.listPayments(query)}
  @Get('admin/earnings') @Roles('ADMIN','SUPER_ADMIN') earnings(@Query() query:FinancialListQueryDto){return this.operations.listEarnings(query)}
  @Post('admin/payouts') @Roles('ADMIN','SUPER_ADMIN') prepare(@CurrentUser() user:AuthenticatedUser,@Body() dto:PreparePayoutDto){return this.operations.preparePayout(user.id,dto)}
  @Post('admin/payouts/:id/approve') @Roles('ADMIN','SUPER_ADMIN') approve(@CurrentUser() user:AuthenticatedUser,@Param('id') id:string,@Body() dto:ApprovePayoutDto){return this.operations.approvePayout(id,user.id,dto)}
  @Post('admin/payments/:id/refund') @Roles('ADMIN','SUPER_ADMIN') refund(@CurrentUser() user:AuthenticatedUser,@Param('id') id:string,@Body() dto:RefundPaymentDto){return this.operations.refundPayment(id,user.id,dto)}
  @Post('admin/earnings/:id/reverse') @Roles('ADMIN','SUPER_ADMIN') reverse(@CurrentUser() user:AuthenticatedUser,@Param('id') id:string,@Body() dto:ReverseEarningDto){return this.operations.reverseEarning(id,user.id,dto)}
  @Post('admin/reconciliation/run') @Roles('ADMIN','SUPER_ADMIN') reconcile(@CurrentUser() user:AuthenticatedUser){return this.operations.reconcilePayouts(user.id)}
}

import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaService } from '../prisma.service';
import { AdminVerificationController } from './admin-verification.controller';
import { AdminVerificationService } from './admin-verification.service';
import { AdminCampaignController } from './admin-campaign.controller';
import { AdminCampaignService } from './admin-campaign.service';
import { AdminSessionController } from './admin-session.controller';
import { AdminSessionService } from './admin-session.service';
import { FinanceModule } from '../finance/finance.module';
import { AdminReportingController } from './admin-reporting.controller';
import { AdminReportingService } from './admin-reporting.service';
import { AdminQueueController } from './admin-queue.controller';
@Module({ imports: [AuthModule,FinanceModule], controllers: [AdminVerificationController, AdminCampaignController, AdminSessionController,AdminReportingController,AdminQueueController], providers: [AdminVerificationService, AdminCampaignService, AdminSessionService,AdminReportingService, PrismaService] })
export class AdminModule {}

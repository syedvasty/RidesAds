import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaService } from '../prisma.service';
import { CampaignController } from './campaign.controller';
import { CampaignService } from './campaign.service';
@Module({ imports: [AuthModule], controllers: [CampaignController], providers: [CampaignService, PrismaService] })
export class CampaignModule {}

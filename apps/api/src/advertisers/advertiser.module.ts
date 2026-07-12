import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaService } from '../prisma.service';
import { AdvertiserController } from './advertiser.controller';
import { AdvertiserService } from './advertiser.service';
@Module({ imports: [AuthModule], controllers: [AdvertiserController], providers: [AdvertiserService, PrismaService] })
export class AdvertiserModule {}

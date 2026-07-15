import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaService } from '../prisma.service';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { LogPushProvider } from './providers';
@Module({ imports: [AuthModule], controllers: [NotificationController], providers: [NotificationService, LogPushProvider, PrismaService], exports: [NotificationService] })
export class NotificationModule {}

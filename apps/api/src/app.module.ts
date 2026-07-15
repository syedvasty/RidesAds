import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health.controller';
import { PrismaService } from './prisma.service';
import { DriverModule } from './drivers/driver.module';
import { AdminModule } from './admin/admin.module';
import { DeviceModule } from './devices/device.module';
import { AdvertiserModule } from './advertisers/advertiser.module';
import { CampaignModule } from './campaigns/campaign.module';
import { GeofenceModule } from './geofences/geofence.module';
import { DisplayModule } from './display/display.module';
import { SessionModule } from './sessions/session.module';
import { FinanceModule } from './finance/finance.module';
import { OfferModule } from './offers/offer.module';
import { FraudModule } from './fraud/fraud.module';
import { NotificationModule } from './notifications/notification.module';
import { SupportModule } from './support/support.module';
import { IntegrationModule } from './integrations/integration.module';
import { validateEnvironment } from './config/environment';
import { RequestContextMiddleware } from './common/request-context.middleware';
import { QueueModule } from './queue/queue.module';
import { StorageModule } from './storage/storage.module';
import { EmailModule } from './email/email.module';
import { DistributedRateLimitMiddleware } from './common/distributed-rate-limit.middleware';
import { MediaModule } from './media/media.module';
import { PrivacyModule } from './privacy/privacy.module';
import { MetricsService } from './common/metrics.service';

@Module({ imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../../.env'], validate: validateEnvironment }), StorageModule, MediaModule, PrivacyModule, EmailModule, AuthModule, DriverModule, AdminModule, DeviceModule, AdvertiserModule, CampaignModule, GeofenceModule, DisplayModule, FinanceModule, OfferModule, FraudModule, NotificationModule, SupportModule, IntegrationModule, SessionModule, QueueModule], controllers: [HealthController], providers: [PrismaService, DistributedRateLimitMiddleware, MetricsService], exports: [PrismaService] })
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) { consumer.apply(DistributedRateLimitMiddleware, RequestContextMiddleware).forRoutes('*'); }
}

import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaService } from '../prisma.service';
import { DeviceController } from './device.controller';
import { DeviceService } from './device.service';
import { DeviceAuthGuard } from './device-auth.guard';
@Module({ imports: [AuthModule], controllers: [DeviceController], providers: [DeviceService, DeviceAuthGuard, PrismaService], exports: [DeviceAuthGuard] })
export class DeviceModule {}

import { Module } from '@nestjs/common';
import { DeviceModule } from '../devices/device.module';
import { PrismaService } from '../prisma.service';
import { DisplayController } from './display.controller';
import { DisplayService } from './display.service';
@Module({ imports: [DeviceModule], controllers: [DisplayController], providers: [DisplayService, PrismaService] })
export class DisplayModule {}

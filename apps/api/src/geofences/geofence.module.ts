import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaService } from '../prisma.service';
import { GeofenceController } from './geofence.controller';
import { GeofenceService } from './geofence.service';
@Module({ imports: [AuthModule], controllers: [GeofenceController], providers: [GeofenceService, PrismaService] })
export class GeofenceModule {}

import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { MediaInspectionService } from './media-inspection.service';
@Module({ providers: [MediaInspectionService, PrismaService], exports: [MediaInspectionService] })
export class MediaModule {}

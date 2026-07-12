import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ReviewVerificationDto } from './admin-verification.dto';
import { AdminVerificationService } from './admin-verification.service';

@ApiTags('admin driver review') @ApiBearerAuth() @Controller('admin/driver-verifications') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADMIN','SUPER_ADMIN')
export class AdminVerificationController {
  constructor(private readonly reviews: AdminVerificationService) {}
  @Get() queue() { return this.reviews.queue(); }
  @Post(':id/review') review(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser, @Body() dto: ReviewVerificationDto) { return this.reviews.review(id, user.id, dto); }
}

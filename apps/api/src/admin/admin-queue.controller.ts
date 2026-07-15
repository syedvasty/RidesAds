import { BadRequestException, Controller, Get, NotFoundException, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { QueueService } from '../queue/queue.service';

@ApiTags('admin queue') @ApiBearerAuth() @Controller('admin/queue')
@UseGuards(JwtAuthGuard,RolesGuard) @Roles('ADMIN','SUPER_ADMIN')
export class AdminQueueController {
  constructor(private readonly queue:QueueService){}
  @Get('health') health(){return this.queue.health()}
  @Get('failed') failed(@Query('limit') limit?:string){return this.queue.failed(Number(limit??50))}
  @Post('failed/:id/replay') async replay(@Param('id') id:string){try{const result=await this.queue.replay(id);if(!result)throw new NotFoundException('Job not found');return result}catch(error){if(error instanceof NotFoundException)throw error;throw new BadRequestException(error instanceof Error?error.message:'Replay failed')}}
}

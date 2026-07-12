import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { StartPassengerSessionDto } from './session.dto';
import { SessionService } from './session.service';

@ApiTags('driver sessions') @ApiBearerAuth() @Controller('driver/sessions') @UseGuards(JwtAuthGuard,RolesGuard) @Roles('DRIVER')
export class SessionController {constructor(private readonly sessions:SessionService){}
  @Get() current(@CurrentUser() user:AuthenticatedUser){return this.sessions.current(user.id)}
  @Post('work/start') startWork(@CurrentUser() user:AuthenticatedUser){return this.sessions.startWork(user.id)}
  @Post('work/stop') stopWork(@CurrentUser() user:AuthenticatedUser){return this.sessions.stopWork(user.id)}
  @Post('passenger/start') startRide(@CurrentUser() user:AuthenticatedUser,@Body() dto:StartPassengerSessionDto){return this.sessions.startRide(user.id,dto)}
  @Post('passenger/:id/end') @HttpCode(200) endRide(@CurrentUser() user:AuthenticatedUser,@Param('id',ParseUUIDPipe) id:string){return this.sessions.endRide(user.id,id)}
}

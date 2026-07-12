import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly database: PrismaService) {}
  @Get('live') live() { return { status: 'ok', service: 'ridesads-api' }; }
  @Get('ready') async ready() {
    try {
      await this.database.$queryRaw`SELECT 1`;
      return { status: 'ok', checks: { api: 'up', database: 'up' } };
    } catch {
      throw new ServiceUnavailableException({ status: 'unavailable', checks: { api: 'up', database: 'down' } });
    }
  }
}

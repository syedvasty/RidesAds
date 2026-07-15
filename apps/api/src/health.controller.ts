import { Controller, Get, Headers, Res, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import type { Response } from 'express';
import { MetricsService } from './common/metrics.service';
import { PrismaService } from './prisma.service';
import { QueueService } from './queue/queue.service';

@Controller()
export class HealthController {
  constructor(private readonly database: PrismaService, private readonly queue: QueueService, private readonly metrics:MetricsService) {}

  @Get('live') live() { return { status: 'ok', service: 'ridesads-api', timestamp: new Date().toISOString() }; }
  @Get('health') async health() { return this.ready(); }
  @Get('ready') async ready() {
    const checks: Record<string, unknown> = { api: 'up' };
    try { await this.database.$queryRaw`SELECT 1`; checks.database = 'up'; }
    catch { checks.database = 'down'; }
    try { Object.assign(checks, await this.queue.health()); }
    catch { checks.redis = 'down'; checks.queue = 'down'; }
    if (checks.database !== 'up' || checks.redis !== 'up' || checks.queue !== 'up') throw new ServiceUnavailableException({ status: 'unavailable', checks });
    return { status: 'ok', checks };
  }

  @Get('health/live') legacyLive() { return this.live(); }
  @Get('health/ready') legacyReady() { return this.ready(); }
  @Get('metrics') async prometheus(@Headers('authorization') authorization:string|undefined,@Res() response:Response){const expected=process.env.METRICS_TOKEN;if(!expected||authorization!==`Bearer ${expected}`)throw new UnauthorizedException();const health=await this.queue.health();response.type('text/plain; version=0.0.4').send(this.metrics.render(health.counts))}
}

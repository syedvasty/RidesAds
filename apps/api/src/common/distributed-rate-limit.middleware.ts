import { HttpException, Injectable, NestMiddleware, OnModuleDestroy } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import IORedis from 'ioredis';

export function rateLimitPolicy(path: string) {
  if (/\/auth\/(login|register|password-reset|email-verification)/.test(path)) return { bucket: 'auth', limit: Number(process.env.RATE_LIMIT_AUTH_PER_MINUTE ?? 10) };
  if (/\/(documents|attachments|creatives)/.test(path)) return { bucket: 'upload', limit: Number(process.env.RATE_LIMIT_UPLOAD_PER_MINUTE ?? 30) };
  if (/\/display\/(heartbeat|telemetry)/.test(path)) return { bucket: 'telemetry', limit: Number(process.env.RATE_LIMIT_TELEMETRY_PER_MINUTE ?? 300) };
  return { bucket: 'api', limit: Number(process.env.RATE_LIMIT_API_PER_MINUTE ?? 600) };
}

@Injectable()
export class DistributedRateLimitMiddleware implements NestMiddleware, OnModuleDestroy {
  private readonly redis = new IORedis(process.env.REDIS_URL!, { lazyConnect: true, maxRetriesPerRequest: 1, enableOfflineQueue: false });
  async use(request: Request, response: Response, next: NextFunction) {
    if (request.path === '/live' || request.path === '/ready' || request.path === '/health') return next();
    const policy = rateLimitPolicy(request.path); const windowSeconds = 60;
    const subject = createHash('sha256').update(request.ip || request.socket.remoteAddress || 'unknown').digest('hex').slice(0,24);
    const window = Math.floor(Date.now() / (windowSeconds * 1000)); const key = `rate:${policy.bucket}:${subject}:${window}`;
    let count: number;
    try { count = Number(await this.redis.eval("local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n", 1, key, windowSeconds)); }
    catch { throw new HttpException('Rate limit service unavailable', 503); }
    response.setHeader('RateLimit-Limit', policy.limit); response.setHeader('RateLimit-Remaining', Math.max(0, policy.limit-count)); response.setHeader('RateLimit-Reset', windowSeconds);
    if (count > policy.limit) throw new HttpException('Too many requests', 429);
    next();
  }
  async onModuleDestroy() { this.redis.disconnect(); }
}

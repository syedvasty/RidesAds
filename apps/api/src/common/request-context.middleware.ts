import { randomUUID } from 'node:crypto';
import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(request: Request, response: Response, next: NextFunction) {
    const startedAt = Date.now();
    const incomingId = request.header('x-correlation-id');
    const correlationId = incomingId && /^[a-zA-Z0-9._:-]{1,128}$/.test(incomingId) ? incomingId : randomUUID();
    response.setHeader('x-correlation-id', correlationId);
    response.on('finish', () => {
      process.stdout.write(`${JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        event: 'http_request_completed',
        correlationId,
        method: request.method,
        path: request.originalUrl,
        statusCode: response.statusCode,
        durationMs: Date.now() - startedAt,
      })}\n`);
    });
    next();
  }
}

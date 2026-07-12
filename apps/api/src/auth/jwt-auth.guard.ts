import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma.service';
import type { AuthenticatedUser } from './auth.types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly db: PrismaService) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; user?: AuthenticatedUser }>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
    const secret = process.env.JWT_ACCESS_SECRET;
    if (scheme !== 'Bearer' || !token || !secret) throw new UnauthorizedException('Bearer token required');
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; email: string; roles: string[]; sv: number }>(token, { secret });
      const user = await this.db.user.findUnique({ where: { id: payload.sub }, select: { status: true, sessionVersion: true, deletedAt: true } });
      if (!user || user.status !== 'ACTIVE' || user.deletedAt || user.sessionVersion !== payload.sv) throw new Error('Session revoked');
      request.user = { id: payload.sub, email: payload.email, roles: payload.roles };
      return true;
    } catch { throw new UnauthorizedException('Invalid or expired access token'); }
  }
}

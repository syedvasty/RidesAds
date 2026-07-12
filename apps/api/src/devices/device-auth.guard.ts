import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { hashDeviceToken } from './device-auth';

export type AuthenticatedDevice = { id: string; driverId: string | null; type: string };
@Injectable()
export class DeviceAuthGuard implements CanActivate {
  constructor(private readonly db: PrismaService) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; device?: AuthenticatedDevice }>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Device' || !token) throw new UnauthorizedException('Device credential required');
    const credential = await this.db.deviceCredential.findUnique({ where: { tokenHash: hashDeviceToken(token) }, include: { device: true } });
    if (!credential || credential.revokedAt || credential.device.status === 'DISABLED') throw new UnauthorizedException('Invalid device credential');
    request.device = { id: credential.device.id, driverId: credential.device.driverId, type: credential.device.type };
    await this.db.deviceCredential.update({ where: { id: credential.id }, data: { lastUsedAt: new Date() } });
    return true;
  }
}

import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { ClaimPairingDto, CreatePairingDto, RegisterDeviceDto } from './device.dto';
import { createPairingCredentials, hashPairingToken } from './pairing';
import { createDeviceToken, hashDeviceToken } from './device-auth';

@Injectable()
export class DeviceService {
  constructor(private readonly db: PrismaService) {}
  async register(dto: RegisterDeviceDto) {
    const existing = await this.db.device.findUnique({ where: { installId: dto.installId } });
    if (existing && existing.publicKey && existing.publicKey !== dto.publicKey) throw new ConflictException('Installation identity is already registered');
    return existing ?? this.db.device.create({ data: { ...dto } });
  }
  async listForDriver(userId: string) {
    const driver = await this.requireDriver(userId);
    return this.db.device.findMany({ where: { driverId: driver.id }, include: { pairings: { where: { revokedAt: null }, orderBy: { createdAt: 'desc' }, take: 1 } } });
  }
  async createPairing(userId: string, dto: CreatePairingDto) {
    const [driver, device] = await Promise.all([this.requireApprovedDriver(userId), this.db.device.findUnique({ where: { id: dto.deviceId } })]);
    if (!device) throw new NotFoundException('Display device not found');
    if (device.driverId && device.driverId !== driver.id) throw new ConflictException('Device is paired with another driver');
    await this.db.devicePairing.updateMany({ where: { deviceId: device.id, pairedAt: null, revokedAt: null }, data: { revokedAt: new Date() } });
    const { code, token } = createPairingCredentials();
    const pairing = await this.db.devicePairing.create({ data: { deviceId: device.id, driverId: driver.id, code, tokenHash: hashPairingToken(token), expiresAt: new Date(Date.now() + 10 * 60_000) } });
    return { pairingId: pairing.id, deviceId: device.id, code, token, expiresAt: pairing.expiresAt, qrPayload: JSON.stringify({ version: 1, code, token }) };
  }
  async claim(dto: ClaimPairingDto) {
    const pairing = await this.db.devicePairing.findUnique({ where: { code: dto.code } });
    if (!pairing || pairing.tokenHash !== hashPairingToken(dto.token) || pairing.revokedAt || pairing.pairedAt || pairing.expiresAt <= new Date()) throw new BadRequestException('Pairing credentials are invalid or expired');
    return this.db.$transaction(async tx => {
      const claimed = await tx.devicePairing.update({ where: { id: pairing.id }, data: { pairedAt: new Date() } });
      const device = await tx.device.update({ where: { id: pairing.deviceId }, data: { driverId: pairing.driverId, status: 'OFFLINE' } });
      await tx.deviceCredential.updateMany({ where: { deviceId: device.id, revokedAt: null }, data: { revokedAt: new Date() } });
      const deviceToken = createDeviceToken();
      await tx.deviceCredential.create({ data: { deviceId: device.id, tokenHash: hashDeviceToken(deviceToken) } });
      await tx.auditLog.create({ data: { action: 'DISPLAY_DEVICE_PAIRED', resourceType: 'Device', resourceId: device.id, metadata: { driverId: pairing.driverId } } });
      return { pairingId: claimed.id, device, deviceToken, authorizationScheme: 'Device' };
    });
  }
  async revoke(userId: string, deviceId: string) {
    const driver = await this.requireDriver(userId);
    const device = await this.db.device.findFirst({ where: { id: deviceId, driverId: driver.id } });
    if (!device) throw new NotFoundException('Paired device not found');
    await this.db.$transaction([
      this.db.devicePairing.updateMany({ where: { deviceId, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.db.device.update({ where: { id: deviceId }, data: { driverId: null, status: 'UNPAIRED' } }),
      this.db.deviceCredential.updateMany({ where: { deviceId, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.db.auditLog.create({ data: { actorUserId: userId, action: 'DISPLAY_DEVICE_UNPAIRED', resourceType: 'Device', resourceId: deviceId } })
    ]);
  }
  private async requireDriver(userId: string) {
    const driver = await this.db.driverProfile.findUnique({ where: { userId } });
    if (!driver) throw new NotFoundException('Driver profile not found');
    return driver;
  }
  private async requireApprovedDriver(userId: string) {
    const driver = await this.requireDriver(userId);
    const approved = await this.db.driverVerification.findFirst({ where: { driverId: driver.id, status: 'APPROVED' } });
    if (!approved) throw new BadRequestException('Driver approval is required before pairing a display');
    return driver;
  }
}

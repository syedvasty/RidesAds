import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hash, verify } from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma.service';
import { LoginDto, RegisterDto } from './dto';
import { EmailService } from '../email/email.service';

const normalize = (email: string) => email.trim().toLowerCase();
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const accepted = { accepted: true };
const lockThreshold = 5;
const lockDurationMs = 15 * 60_000;

@Injectable()
export class AuthService {
  constructor(private readonly db: PrismaService, private readonly jwt: JwtService, private readonly email?: EmailService) {}

  async register(dto: RegisterDto) {
    const email = normalize(dto.email);
    if (await this.db.user.findUnique({ where: { email } })) throw new ConflictException('Account already exists');
    const passwordHash = await hash(dto.password);
    const user = await this.db.$transaction(async tx => {
      const created = await tx.user.create({ data: { email, passwordHash, status: 'PENDING_VERIFICATION' } });
      const role = await tx.role.upsert({ where: { code: dto.accountType }, update: {}, create: { code: dto.accountType, name: dto.accountType.toLowerCase() } });
      await tx.userRole.create({ data: { userId: created.id, roleId: role.id } });
      return created;
    });
    await this.createAuthToken(user.id, user.email, 'EMAIL_VERIFICATION', 24 * 60 * 60_000);
    return { id: user.id, email: user.email, emailVerificationRequired: true };
  }

  async login(dto: LoginDto) {
    const user = await this.db.user.findUnique({ where: { email: normalize(dto.email) }, include: { roles: { include: { role: true } } } });
    const passwordValid = Boolean(user?.passwordHash) && await verify(user!.passwordHash!, dto.password).catch(() => false);
    if (!user || !passwordValid) {
      if (user) await this.recordFailedLogin(user.id, user.failedLoginAttempts);
      throw new UnauthorizedException('Invalid credentials');
    }
    if (user.status === 'SUSPENDED') throw new UnauthorizedException('Invalid credentials');
    if (user.lockedUntil && user.lockedUntil > new Date()) throw new UnauthorizedException('Account temporarily locked');
    if (!user.emailVerifiedAt || user.status === 'PENDING_VERIFICATION') throw new UnauthorizedException('Email verification required');
    if (user.status === 'LOCKED' || user.failedLoginAttempts) await this.db.user.update({ where: { id: user.id }, data: { status: 'ACTIVE', failedLoginAttempts: 0, lockedUntil: null } });
    return this.issue(user.id, user.email, user.roles.map(({ role }) => role.code), user.sessionVersion);
  }

  async refresh(raw: string) {
    const existing = await this.db.refreshToken.findUnique({ where: { tokenHash: digest(raw) }, include: { user: { include: { roles: { include: { role: true } } } } } });
    if (!existing || existing.expiresAt <= new Date()) throw new UnauthorizedException('Invalid refresh token');
    if (existing.revokedAt) {
      await this.db.$transaction([
        this.db.refreshToken.updateMany({ where: { userId: existing.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
        this.db.user.update({ where: { id: existing.userId }, data: { sessionVersion: { increment: 1 } } }),
      ]);
      throw new UnauthorizedException('Refresh token reuse detected; all sessions revoked');
    }
    if (existing.user.status !== 'ACTIVE' || !existing.user.emailVerifiedAt) throw new UnauthorizedException('Account is not active');
    await this.db.refreshToken.update({ where: { id: existing.id }, data: { revokedAt: new Date() } });
    return this.issue(existing.user.id, existing.user.email, existing.user.roles.map(({ role }) => role.code), existing.user.sessionVersion, existing.id);
  }

  async logout(raw: string) { await this.db.refreshToken.updateMany({ where: { tokenHash: digest(raw), revokedAt: null }, data: { revokedAt: new Date() } }); }

  async sessions(userId: string) {
    return this.db.refreshToken.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, createdAt: true, expiresAt: true, rotatedFromId: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async revokeSession(userId: string, id: string) {
    const result = await this.db.refreshToken.updateMany({ where: { id, userId, revokedAt: null }, data: { revokedAt: new Date() } });
    if (result.count) await this.db.auditLog.create({ data: { actorUserId: userId, action: 'SESSION_REVOKED', resourceType: 'RefreshToken', resourceId: id } });
  }

  async revokeAllSessions(userId: string) {
    await this.db.$transaction([
      this.db.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.db.user.update({ where: { id: userId }, data: { sessionVersion: { increment: 1 } } }),
      this.db.auditLog.create({ data: { actorUserId: userId, action: 'ALL_SESSIONS_REVOKED', resourceType: 'User', resourceId: userId } }),
    ]);
  }

  async requestEmailVerification(email: string) {
    const user = await this.db.user.findUnique({ where: { email: normalize(email) } });
    if (user && !user.emailVerifiedAt && user.status !== 'SUSPENDED') await this.createAuthToken(user.id, user.email, 'EMAIL_VERIFICATION', 24 * 60 * 60_000);
    return accepted;
  }

  async verifyEmail(raw: string) {
    const token = await this.validAuthToken(raw, 'EMAIL_VERIFICATION');
    await this.db.$transaction([
      this.db.authToken.update({ where: { id: token.id }, data: { usedAt: new Date() } }),
      this.db.user.update({ where: { id: token.userId }, data: { emailVerifiedAt: new Date(), status: 'ACTIVE', failedLoginAttempts: 0, lockedUntil: null } }),
      this.db.auditLog.create({ data: { actorUserId: token.userId, action: 'EMAIL_VERIFIED', resourceType: 'User', resourceId: token.userId } }),
    ]);
  }

  async requestPasswordReset(email: string) {
    const user = await this.db.user.findUnique({ where: { email: normalize(email) } });
    if (user?.emailVerifiedAt && user.status !== 'SUSPENDED') await this.createAuthToken(user.id, user.email, 'PASSWORD_RESET', 60 * 60_000);
    return accepted;
  }

  async resetPassword(raw: string, password: string) {
    const token = await this.validAuthToken(raw, 'PASSWORD_RESET');
    const passwordHash = await hash(password);
    await this.db.$transaction([
      this.db.authToken.update({ where: { id: token.id }, data: { usedAt: new Date() } }),
      this.db.user.update({ where: { id: token.userId }, data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null, status: 'ACTIVE', sessionVersion: { increment: 1 } } }),
      this.db.refreshToken.updateMany({ where: { userId: token.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.db.auditLog.create({ data: { actorUserId: token.userId, action: 'PASSWORD_RESET', resourceType: 'User', resourceId: token.userId } }),
    ]);
  }

  private async validAuthToken(raw: string, purpose: string) {
    const token = await this.db.authToken.findUnique({ where: { tokenHash: digest(raw) } });
    if (!token || token.purpose !== purpose || token.usedAt || token.expiresAt <= new Date()) throw new UnauthorizedException('Invalid or expired token');
    return token;
  }

  private async createAuthToken(userId: string, email: string, purpose: string, ttlMs: number) {
    const raw = randomBytes(32).toString('base64url');
    const pending = await this.db.$transaction(async tx => {
      await tx.authToken.deleteMany({ where: { userId, purpose, usedAt: null } });
      await tx.authToken.create({ data: { userId, purpose, tokenHash: digest(raw), expiresAt: new Date(Date.now() + ttlMs) } });
      const baseUrl = process.env.ADVERTISER_PUBLIC_URL ?? (process.env.ADVERTISER_PUBLIC_HOST ? `https://${process.env.ADVERTISER_PUBLIC_HOST}` : 'http://localhost:3000');
      const route = purpose === 'PASSWORD_RESET' ? 'reset-password' : 'verify-email';
      const payload = { email, actionUrl: `${baseUrl}/${route}?token=${encodeURIComponent(raw)}` };
      const notification = await tx.notification.create({ data: { userId, type: purpose, channel: 'EMAIL', status: 'PENDING', payload } });
      return { notification, payload };
    });
    if (this.email) {
      try { const delivered = await this.email.send({ email, type: purpose, payload: pending.payload }); await this.db.notification.update({ where: { id: pending.notification.id }, data: { status: 'DELIVERED', providerMessageId: delivered.messageId, deliveredAt: new Date() } }); }
      catch (error) { await this.db.notification.update({ where: { id: pending.notification.id }, data: { status: 'FAILED', failureReason: error instanceof Error ? error.message : 'Email delivery failed' } }); }
    }
  }

  private async recordFailedLogin(userId: string, currentAttempts: number) {
    const attempts = currentAttempts + 1;
    await this.db.user.update({ where: { id: userId }, data: attempts >= lockThreshold ? { failedLoginAttempts: attempts, status: 'LOCKED', lockedUntil: new Date(Date.now() + lockDurationMs) } : { failedLoginAttempts: attempts } });
  }

  private async issue(id: string, email: string, roles: string[], sessionVersion: number, rotatedFromId?: string) {
    const raw = randomBytes(48).toString('base64url');
    await this.db.refreshToken.create({ data: { userId: id, tokenHash: digest(raw), rotatedFromId, expiresAt: new Date(Date.now() + 30 * 86400000) } });
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret || secret.length < 32) throw new Error('JWT_ACCESS_SECRET must contain at least 32 characters');
    return { accessToken: await this.jwt.signAsync({ sub: id, email, roles, sv: sessionVersion }, { secret, expiresIn: '15m' }), refreshToken: raw, tokenType: 'Bearer', expiresIn: 900 };
  }
}

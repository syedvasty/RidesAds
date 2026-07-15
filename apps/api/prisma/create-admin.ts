import { PrismaClient } from '@prisma/client';
import { hash } from 'argon2';

const db = new PrismaClient();

function argument(name: string) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main() {
  const email = (argument('email') ?? process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Provide a valid email with --email or ADMIN_EMAIL');
  if (password.length < 14) throw new Error('Set ADMIN_PASSWORD to at least 14 characters; it is never accepted as a command-line argument');
  const passwordHash = await hash(password);
  const result = await db.$transaction(async tx => {
    const role = await tx.role.upsert({ where: { code: 'ADMIN' }, update: {}, create: { code: 'ADMIN', name: 'administrator' } });
    const user = await tx.user.upsert({ where: { email }, update: { passwordHash, status: 'ACTIVE', emailVerifiedAt: new Date(), failedLoginAttempts: 0, lockedUntil: null, sessionVersion: { increment: 1 } }, create: { email, passwordHash, status: 'ACTIVE', emailVerifiedAt: new Date() } });
    await tx.userRole.upsert({ where: { userId_roleId: { userId: user.id, roleId: role.id } }, update: {}, create: { userId: user.id, roleId: role.id } });
    await tx.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    await tx.auditLog.create({ data: { actorUserId: user.id, action: 'INITIAL_ADMIN_PROVISIONED', resourceType: 'User', resourceId: user.id, reason: 'Operator CLI provisioning' } });
    return user;
  });
  process.stdout.write(`Administrator ready: ${result.email}\n`);
}

main().catch(error => { process.stderr.write(`${error instanceof Error ? error.message : 'Administrator provisioning failed'}\n`); process.exitCode = 1; }).finally(() => db.$disconnect());

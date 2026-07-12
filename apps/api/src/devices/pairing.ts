import { createHash, randomBytes, randomInt } from 'node:crypto';
export const hashPairingToken = (token: string) => createHash('sha256').update(token).digest('hex');
export function createPairingCredentials() {
  return { code: randomInt(100000, 1000000).toString(), token: randomBytes(32).toString('base64url') };
}

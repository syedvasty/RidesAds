import { createHash, randomBytes } from 'node:crypto';
export const hashDeviceToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const createDeviceToken = () => randomBytes(48).toString('base64url');

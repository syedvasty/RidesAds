export type ApiError = { code: string; message: string; correlationId: string; details?: Record<string, unknown> };
export type Page<T> = { data: T[]; page: number; pageSize: number; total: number };
export type UserRole = 'DRIVER' | 'ADVERTISER' | 'ADVERTISER_MEMBER' | 'ADMIN' | 'SUPER_ADMIN' | 'SUPPORT_AGENT';

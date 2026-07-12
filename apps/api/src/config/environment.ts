const minimumSecretLength = 32;

function requireValue(environment: Record<string, unknown>, name: string) {
  const value = String(environment[name] ?? '').trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export function validateEnvironment(environment: Record<string, unknown>) {
  const nodeEnv = String(environment.NODE_ENV ?? 'development');
  const accessSecret = requireValue(environment, 'JWT_ACCESS_SECRET');
  const refreshSecret = requireValue(environment, 'JWT_REFRESH_SECRET');
  requireValue(environment, 'DATABASE_URL');

  if (accessSecret.length < minimumSecretLength || refreshSecret.length < minimumSecretLength) {
    throw new Error(`JWT secrets must each be at least ${minimumSecretLength} characters`);
  }
  if (accessSecret === refreshSecret) throw new Error('JWT access and refresh secrets must be different');

  const realTransactionsEnabled = String(environment.REAL_TRANSACTIONS_ENABLED ?? 'false') === 'true';
  if (realTransactionsEnabled && nodeEnv !== 'production') {
    throw new Error('REAL_TRANSACTIONS_ENABLED may only be true when NODE_ENV=production');
  }
  if (realTransactionsEnabled && environment.PAYMENT_PROVIDER !== 'stripe') {
    throw new Error('Real transactions require PAYMENT_PROVIDER=stripe');
  }

  return { ...environment, NODE_ENV: nodeEnv };
}

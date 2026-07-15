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
  requireValue(environment, 'REDIS_URL');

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

  if (nodeEnv === 'production') {
    for (const name of ['S3_BUCKET','S3_REGION','AWS_ACCESS_KEY_ID','AWS_SECRET_ACCESS_KEY','MALWARE_SCANNER_URL','MEDIA_PROCESSOR_URL','EMAIL_PROVIDER_API_KEY','EMAIL_FROM_ADDRESS','METRICS_TOKEN']) requireValue(environment,name);
    if (environment.EMAIL_PROVIDER !== 'resend') throw new Error('Production requires EMAIL_PROVIDER=resend');
    if (String(environment.STORAGE_PROVIDER ?? 's3') !== 's3') throw new Error('Production requires private S3-compatible storage');
    if (!String(environment.MALWARE_SCANNER_URL).startsWith('https://')) throw new Error('MALWARE_SCANNER_URL must use HTTPS in production');
    if (!String(environment.MEDIA_PROCESSOR_URL).startsWith('https://')) throw new Error('MEDIA_PROCESSOR_URL must use HTTPS in production');
  }

  return { ...environment, NODE_ENV: nodeEnv };
}

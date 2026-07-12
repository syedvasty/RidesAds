export const accountActions = {
  register: '/auth/register',
  'request-verification': '/auth/email-verification/request',
  'confirm-verification': '/auth/email-verification/confirm',
  'request-reset': '/auth/password-reset/request',
  'confirm-reset': '/auth/password-reset/confirm',
} as const;
export function accountPath(action: string) { return accountActions[action as keyof typeof accountActions] ?? null; }

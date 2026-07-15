import { Injectable, Logger } from '@nestjs/common';
type EmailInput = { email: string; type: string; payload: Record<string, unknown> };
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  async send(input: EmailInput) {
    const provider = process.env.EMAIL_PROVIDER ?? (process.env.NODE_ENV === 'production' ? 'disabled' : 'log');
    if (provider === 'log' && process.env.NODE_ENV !== 'production') { const messageId = `local-email-${Date.now()}`; this.logger.log(JSON.stringify({ event: 'email_logged', messageId, recipient: input.email, type: input.type })); return { messageId }; }
    if (provider !== 'resend') throw new Error('Transactional email provider is not configured');
    const apiKey = process.env.EMAIL_PROVIDER_API_KEY; const from = process.env.EMAIL_FROM_ADDRESS;
    if (!apiKey || !from) throw new Error('EMAIL_PROVIDER_API_KEY and EMAIL_FROM_ADDRESS are required');
    const actionUrl = typeof input.payload.actionUrl === 'string' ? input.payload.actionUrl : undefined;
    const subject = input.type === 'PASSWORD_RESET' ? 'Reset your RidesAds password' : input.type === 'EMAIL_VERIFICATION' ? 'Verify your RidesAds email' : `RidesAds: ${input.type.replaceAll('_', ' ').toLowerCase()}`;
    const html = actionUrl ? `<p>${escapeHtml(subject)}</p><p><a href="${escapeHtml(actionUrl)}">Continue securely</a></p><p>This link expires automatically. If you did not request it, ignore this email.</p>` : `<p>${escapeHtml(subject)}</p>`;
    const response = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' }, body: JSON.stringify({ from, to: [input.email], subject, html }) });
    if (!response.ok) throw new Error(`Email provider rejected request (${response.status})`);
    const result = await response.json() as { id?: string }; if (!result.id) throw new Error('Email provider returned no message id'); return { messageId: result.id };
  }
}
function escapeHtml(value: string) { return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[character]!); }

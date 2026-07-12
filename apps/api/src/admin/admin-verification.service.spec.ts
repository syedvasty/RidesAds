import { describe, expect, it } from 'vitest';
import { canTransitionVerification } from './admin-verification.service';
describe('driver verification state machine', () => {
  it('allows submitted applications to enter review', () => expect(canTransitionVerification('SUBMITTED','UNDER_REVIEW')).toBe(true));
  it('does not allow rejected applications to be silently approved', () => expect(canTransitionVerification('REJECTED','APPROVED')).toBe(false));
  it('allows approved drivers to be suspended', () => expect(canTransitionVerification('APPROVED','SUSPENDED')).toBe(true));
});

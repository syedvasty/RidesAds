import { describe, expect, it } from 'vitest';
import { canReviewCampaign } from './admin-campaign.service';
describe('campaign review state machine', () => {
  it('accepts submitted campaigns for review', () => expect(canReviewCampaign('SUBMITTED','UNDER_REVIEW')).toBe(true));
  it('permits approval after review', () => expect(canReviewCampaign('UNDER_REVIEW','APPROVED')).toBe(true));
  it('prevents archived campaigns from bypassing submission', () => expect(canReviewCampaign('ARCHIVED','APPROVED')).toBe(false));
});

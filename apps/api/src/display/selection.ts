type CampaignCandidate = { status: string; startsAt: Date | null; endsAt: Date | null; targetingRules: { type: string; config: unknown }[] };
export function campaignIsEligible(candidate: CampaignCandidate, now: Date, deviceType: string, matchingGeofenceIds: Set<string>) {
  if (!['APPROVED','SCHEDULED','ACTIVE'].includes(candidate.status)) return false;
  if (candidate.startsAt && candidate.startsAt > now || candidate.endsAt && candidate.endsAt <= now) return false;
  return candidate.targetingRules.every(rule => {
    const config = rule.config as Record<string, unknown>;
    if (rule.type === 'GEOFENCE') return typeof config.geofenceId === 'string' && matchingGeofenceIds.has(config.geofenceId);
    if (rule.type === 'DEVICE_TYPE') return !Array.isArray(config.types) || config.types.includes(deviceType);
    if (rule.type === 'SCHEDULE' && Array.isArray(config.daysOfWeek)) return config.daysOfWeek.includes(now.getUTCDay());
    return true;
  });
}

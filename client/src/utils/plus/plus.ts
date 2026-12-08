// Timelines Plus. The paywall stays OFF until there are users (Phillip,
// Dec 8), so every feature works for everyone. Features that cost money to
// run (paid data or AI) are built but switched off separately.

/** Flip to true when Plus launches. While false, nobody is asked to pay. */
export const PLUS_ENFORCED = false;

/** Flip to true once the paid services behind these are set up and paid for. */
export const PAID_SERVICES_ON = false;

export type PlusFeature =
  | 'visa_alerts'
  | 'passport_expiry'
  | 'share_link'
  | 'travel_journal'
  | 'widgets'
  | 'flight_alerts'
  | 'ai_day_planner'
  | 'email_bookings';

/** Need a paid outside service (flight data, AI, inbound email). */
const NEEDS_PAID_SERVICE: PlusFeature[] = ['flight_alerts', 'ai_day_planner', 'email_bookings'];

/** Is this feature switched on at all (free to run, or its paid service is on)? */
export function featureOn(feature: PlusFeature) {
  return PAID_SERVICES_ON || !NEEDS_PAID_SERVICE.includes(feature);
}

/** Can this person use it? While Plus isn't enforced, yes if it's on. */
export function canUse(feature: PlusFeature, hasPlus = false) {
  return featureOn(feature) && (!PLUS_ENFORCED || hasPlus);
}

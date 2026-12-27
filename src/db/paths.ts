/**
 * Where each card lives in Firestore. The one place collection names are
 * written; see `context/features/pending/database.md` → Data.
 */
export const paths = {
  /** Every host card at once, for a query on them. */
  users: "users",
  user: (uid: string) => `users/${uid}`,
  events: "events",
  event: (eventId: string) => `events/${eventId}`,
  invitation: (eventId: string) => `events/${eventId}/invitation/content`,
  replies: (eventId: string) => `events/${eventId}/replies`,
  /** Every event's replies at once, for a collection group query. */
  replyGroup: "replies",
  reply: (eventId: string, replyId: string) =>
    `events/${eventId}/replies/${replyId}`,
  guestList: (eventId: string) => `events/${eventId}/guestList/names`,
  seating: (eventId: string) => `events/${eventId}/seating/chart`,
  slug: (slug: string) => `slugs/${slug}`,
  /** How many deleted events were on a template. */
  templateCount: (templateId: string) => `templateCounts/${templateId}`,
  payments: "payments",
  rateLimit: (key: string) => `rateLimits/${key}`,
  /** A scheduled job's status card, e.g. `jobs/cleanup`. */
  job: (name: string) => `jobs/${name}`,
};

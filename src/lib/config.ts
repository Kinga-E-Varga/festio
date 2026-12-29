/**
 * Days after the event date when an invitation and all of its guest data are
 * deleted automatically (GDPR). This is the single source of truth for the
 * retention window — read it from here, never inline the number.
 */
export const GUEST_DATA_RETENTION_DAYS = 60;

/**
 * The hidden reply cap sits above the host's expected guests by the larger of
 * these two: a share of the expected number, or a flat number of people.
 */
export const REPLY_CAP_MARGIN = 0.5;
export const REPLY_CAP_MIN_EXTRA = 20;

/** Days before the reply form closes at which the host is warned. */
export const REPLIES_CLOSING_SOON_DAYS = 7;

/** Days a deleted event's link stays blocked, so old printed cards never open a stranger's invitation. */
export const SLUG_BLOCK_DAYS = 365;

/** The Terms (with the DPA) a new host accepts; a new version can be asked for again. */
export const TERMS_VERSION = "2026-01";

/** How long a host stays signed in: Firebase's longest session cookie. */
export const SESSION_DAYS = 14;

/** Replies one visitor can send to one link in an hour; more get "too many tries". */
export const REPLY_LIMIT_PER_HOUR = 5;

/** Wrong passwords one visitor can try on one Protected link in an hour. */
export const PASSWORD_LIMIT_PER_HOUR = 10;

/** Saves one host account can make in an hour, every kind counted; more get "too many saves". */
export const HOST_SAVE_LIMIT_PER_HOUR = 150;

/** Sent ticks on pre-loaded names one host can make in an hour, counted apart from saves. */
export const SENT_MARK_LIMIT_PER_HOUR = 600;

/** Exports one host account can make in an hour, a printable's PDF and the guest data counted together, apart from saves. */
export const EXPORT_LIMIT_PER_HOUR = 20;

/** How long the pass that opens an event's paper page to the PDF service lasts. */
export const PAPER_PASS_SECONDS = 120;

/** How far a printable's colour or photo runs past the cut line on every side, in mm. */
export const PRINT_BLEED_MM = 3;

/**
 * The most guests a host can invite, so the reply cap, which stops guests and
 * host alike, is at most 900 people. Bigger events contact us.
 */
export const EXPECTED_GUESTS_MAX = 600;

/** How long a browser keeps a Protected invitation open once its password is typed. */
export const UNLOCK_DAYS = 30;

/**
 * A host save counts only the replies its change can reach, found in rounds
 * (`readChangeGroup`). Past either limit it counts every reply instead.
 */
export const GROUP_MAX_ROUNDS = 3;
export const GROUP_MAX_NAMES = 300;

/** How long the server remembers a read it can reuse (a link, an invitation) before reading again. */
export const MEMO_TTL_MINUTES = 60;

/** Most entries one of those memories holds; past it the least recently used goes first. */
export const MEMO_MAX_ENTRIES = 1000;

/** The most questions a reply form asks, ours and the host's own; archived ones don't count. */
export const QUESTIONS_MAX = 10;

/** Dev only: the largest sample photo the template preview takes (`api/dev/sample-photo`). */
export const SAMPLE_PHOTO_MAX_MB = 10;

/** A host's photo, after the browser shrinks it: the longest side in pixels, the same for every photo field. */
export const PHOTO_MAX_SIDE = 3200;

/** A host's photo, after shrinking: the most it may weigh, in MB. The upload route checks it. */
export const PHOTO_MAX_MB = 4;

/** A photo the host picks, before shrinking: the biggest the device may hand over, in MB. */
export const PHOTO_PICK_MAX_MB = 20;

/** The most files one event's Storage folder may hold, photos in use and unsaved ones together. */
export const PHOTO_FOLDER_MAX = 30;

/** A photo another editor just uploaded for its own save is never deleted; the next save or the guest data's deletion clears it. */
export const PHOTO_DELETE_GRACE_MINUTES = 10;

/** How long a save waits for the photo clean-up before answering anyway: Storage retries a failure for over a minute. */
export const PHOTO_CLEANUP_WAIT_SECONDS = 5;

/** How long a deleted or replaced photo may still be served from a cache (the CDN, `next/image`'s), in seconds. */
export const PHOTO_CACHE_SECONDS = 86400;

/** How long the dashboard waits after a change from another tab or a guest before it asks the server again. */
export const LIVE_REFRESH_QUIET_MS = 1000;

/** Seconds the "send the link again" button waits after a send (Firebase limits it too). */
export const RESEND_WAIT_SECONDS = 60;

/** The day (`MM-DD`) each account's free event comes back, once a year. */
export const FREE_EVENT_RESET = "01-01";

/**
 * The one clock that day is read on, for every account: an event's own zone
 * is the browser's pick, so switching it near the reset could earn extra free events.
 */
export const FREE_EVENT_ZONE = "Europe/Bucharest";

/** Milliseconds of quiet in the editor before a draft's changes are written to the browser. */
export const DRAFT_SAVE_DELAY_MS = 800;

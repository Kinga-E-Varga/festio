/*
 * The event card's value list and limits, without Zod, so client forms can
 * import them without shipping Zod to the browser. The schemas read them too.
 */

/** Keys into the `Occasions` message namespace, in the order they are offered. */
export const EVENT_KINDS = [
  "wedding",
  "engagement",
  "bachelorParty",
  "christening",
  "birthday",
  "kidsParty",
  "dinnerParty",
  "reunion",
  "other",
] as const;

/** The shortest event name, spaces at either end not counted. */
export const TITLE_MIN = 3;
export const TITLE_MAX = 80;

/** A Protected invitation's password: at least 4 letters or digits. */
export const PASSWORD_PATTERN = /^[A-Za-z0-9]{4,}$/;

/** The longest message a frozen invitation shows. */
export const FREEZE_MESSAGE_MAX = 300;

/** The longest name a host's account takes. */
export const HOST_NAME_MAX = 80;

/** The shortest password a host's account takes. */
export const ACCOUNT_PASSWORD_MIN = 8;

/** The longest name in a reply, guest's or host's. */
export const RSVP_NAME_MAX = 60;

/** The longest note a guest leaves the host. */
export const RSVP_NOTE_MAX = 300;

/** The longest text answer, and the longest Other of a needs question. */
export const RSVP_ANSWER_MAX = 200;

/** The most people one reply answers for. */
export const RSVP_PEOPLE_MAX = 10;

/** The longest wording of a host's own question. */
export const RSVP_QUESTION_MAX = 120;

/** A choice question's fewest and most options, and its longest option. */
export const RSVP_OPTIONS_MIN = 2;
export const RSVP_OPTIONS_MAX = 8;
export const RSVP_OPTION_MAX = 60;

/** The Signature printable's own words: as many as the invitation's text box takes. */
export const CONCERTINA_TEXT_MAX = 300;
/** Its start times and small lines: one per location, each kept under its location's own words (what happens there, the place or its address) and a number when two say the same. */
export const CONCERTINA_PLACES_MAX = 3;
export const CONCERTINA_PLACE_MAX = 203;
/** What happens at a location, edited for it: as long as online. */
export const CONCERTINA_PLACE_LABEL_MAX = 40;
/** Its schedule's events left out: at most all of them (four days of six), each under its own words (the date, the time, what happens). */
export const CONCERTINA_EVENTS_MAX = 24;
export const CONCERTINA_EVENT_MAX = 77;
/** Its contacts left out: at most all of them, each under its own words (what for, the name, the phone or email). */
export const CONCERTINA_PEOPLE_MAX = 4;
export const CONCERTINA_PERSON_MAX = 182;
/** A title edited for it (the location's, the schedule's, the contact's, the reply's): two heading lines, as online. */
export const CONCERTINA_TITLE_MAX = 161;
/** Its helpful notes: how many fit a page, and each one's words, as many as the longest words online they can start as (two heading lines; the text and the section's line). */
export const CONCERTINA_NOTES_MAX = 3;
export const CONCERTINA_NOTE_TITLE_MAX = 161;
export const CONCERTINA_NOTE_BODY_MAX = 541;

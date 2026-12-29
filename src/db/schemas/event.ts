import { z } from "zod";
import {
  CONCERTINA_EVENT_MAX,
  CONCERTINA_EVENTS_MAX,
  CONCERTINA_NOTE_BODY_MAX,
  CONCERTINA_NOTE_TITLE_MAX,
  CONCERTINA_NOTES_MAX,
  CONCERTINA_PEOPLE_MAX,
  CONCERTINA_PERSON_MAX,
  CONCERTINA_PLACE_LABEL_MAX,
  CONCERTINA_PLACE_MAX,
  CONCERTINA_TEXT_MAX,
  CONCERTINA_PLACES_MAX,
  CONCERTINA_TITLE_MAX,
  FREEZE_MESSAGE_MAX,
  PASSWORD_PATTERN,
  RSVP_OPTION_MAX,
  RSVP_OPTIONS_MAX,
  RSVP_OPTIONS_MIN,
  RSVP_QUESTION_MAX,
  TITLE_MAX,
  TITLE_MIN,
} from "@/db/limits";
import {
  accessNeedSchema,
  ageGroupSchema,
  dietNeedSchema,
} from "@/db/schemas/reply";
import { EXPECTED_GUESTS_MAX, QUESTIONS_MAX } from "@/lib/config";
import { SLUG_MAX, SLUG_MIN, SLUG_PATTERN } from "@/lib/slug";
import {
  countSchema,
  dateSchema,
  idSchema,
  languageSchema,
  localDateTimeSchema,
  momentSchema,
  packageSchema,
  timeZoneSchema,
  versionSchema,
} from "@/db/schemas/common";

/** `events/{eventId}` — one card per event. */

export const visibilitySchema = z.enum(["hidden", "public", "protected"]);

/**
 * A link's shape only. Whether a link can be taken (not reserved) is checked
 * where it changes: a name reserved later never breaks an event that has it.
 */
export const slugSchema = z
  .string()
  .min(SLUG_MIN)
  .max(SLUG_MAX)
  .regex(SLUG_PATTERN);

export const questionScopeSchema = z.enum(["person", "reply"]);

/**
 * Questions of ours the host can switch on or off. Their kind, scope, wording
 * and options live in `src/lib/suggested.ts`; the card keeps only the switches.
 */
export const suggestedIdSchema = z.enum([
  "age",
  "diet",
  "transport",
  "song",
  "accessibility",
  "accommodation",
  "phone",
]);

/** The suggested yes/no questions the summary counts, for the Overview. */
export const suggestedCountIdSchema = suggestedIdSchema.extract([
  "transport",
  "accommodation",
]);

/** A host's own id never takes a suggested one, so an answer's key is never ambiguous. */
const customIdSchema = idSchema.refine(
  (id) => !suggestedIdSchema.safeParse(id).success,
  "Taken by a suggested question",
);

/**
 * A question's fields, from its wording and options. The stored card takes
 * any length (a limit added later must never make a saved card unreadable);
 * what the host sends is held to the limits.
 */
function questionKinds<Extra extends z.ZodRawShape>(
  label: z.ZodString,
  options: z.ZodType<{ id: string; label: string }[]>,
  extra: Extra,
) {
  const base = {
    id: customIdSchema,
    /** The host's own wording, in the invitation's language. */
    label,
    scope: questionScopeSchema,
    required: z.boolean(),
    /** Hidden from the form; its answers still show and export. */
    archived: z.boolean(),
    ...extra,
  };
  return z.discriminatedUnion("kind", [
    z.object({ ...base, kind: z.literal("choice"), options }),
    z.object({ ...base, kind: z.literal("yesNo") }),
    z.object({ ...base, kind: z.literal("text") }),
  ]);
}

/** A host's own question. Asked only of people coming. */
export const customQuestionSchema = questionKinds(
  z.string().trim().min(1),
  z.array(z.object({ id: idSchema, label: z.string().trim().min(1) })).min(1),
  {
    /**
     * A reply has answered it: its type and scope are fixed, Required can
     * only go off, it is archived rather than deleted. Set by the reply's
     * save, never by the browser; never goes back. A card saved before the
     * flag reads as not answered.
     */
    answered: z.boolean().default(false),
  },
);

/** The card of a suggested question: only the host's switches. */
const suggestedSwitches = {
  id: suggestedIdSchema,
  suggested: z.literal(true),
  required: z.boolean(),
  /** Hidden from the form; its answers still show and export. */
  archived: z.boolean(),
};

export const suggestedQuestionSchema = z.object({
  ...suggestedSwitches,
  /** As on a host's own question. */
  answered: z.boolean().default(false),
});

/** What the card stores for a question: the host's own, or a suggested one's switches. */
export const storedQuestionSchema = z.union([
  customQuestionSchema,
  suggestedQuestionSchema,
]);

/** A host's question as the editor sends it: held to the limits, no `answered`. */
const customInputSchema = questionKinds(
  z.string().trim().min(1).max(RSVP_QUESTION_MAX),
  z
    .array(
      z.object({
        id: idSchema,
        label: z.string().trim().min(1).max(RSVP_OPTION_MAX),
      }),
    )
    .min(RSVP_OPTIONS_MIN)
    .max(RSVP_OPTIONS_MAX)
    .refine(unique, "Two options with one id"),
  {},
);

function unique(items: { id: string }[]): boolean {
  return new Set(items.map(({ id }) => id)).size === items.length;
}

/** A question as the host's editor sends it: held to the limits, no `answered`. */
export const questionInputSchema = z.union([
  customInputSchema,
  z.object(suggestedSwitches),
]);

/** The host's whole list, archived ones too, in the form's order. */
export const questionsInputSchema = z
  .array(questionInputSchema)
  .refine(unique, "Two questions with one id")
  .refine(
    (list) => list.filter(({ archived }) => !archived).length <= QUESTIONS_MAX,
    "Too many questions",
  );

export const printShapeSchema = z.enum(["flat", "folded"]);

/** The printable's settings, saved on Save or Export. */
export const printSettingsSchema = z.object({
  shape: printShapeSchema,
  /** Whether the faces the host writes are printed on the template's colour or on bare paper. */
  tinted: z.boolean(),
  /**
   * The larger of the two printed lines. It opens on the invitation's RSVP
   * message, which is only where it starts — the two are separate from the
   * first keystroke, and editing one never touches the other.
   */
  headline: z.string(),
  /** The smaller line under it, pointing the guest at the link. */
  note: z.string(),
});

const concertinaNoteSchema = z.object({
  title: z.string().max(CONCERTINA_NOTE_TITLE_MAX),
  body: z.string().max(CONCERTINA_NOTE_BODY_MAX),
  /** Switched off: kept, not printed. */
  off: z.boolean().optional(),
});

/**
 * The Signature printable's settings (a concertina card of four pages),
 * saved on Save or Export: what pages 2 to 4 hold, page 1 being the cover.
 * Ids are stored, so never renamed.
 */
export const concertinaSchema = z.object({
  /** Whether the pages after the cover are printed on the palette's colours or on bare paper. */
  tinted: z.boolean(),
  second: z.enum(["text", "textLocation", "location"]),
  third: z.enum(["location", "schedule", "notes"]),
  last: z.enum(["reply", "replyContact"]),
  /** The card's own words: they open on the invitation's text box, or Festio's words without one, and part from it once saved. */
  text: z.string().max(CONCERTINA_TEXT_MAX),
  /** When each location starts, printed while the schedule isn't on the card; `place` is `placeKey`. */
  times: z
    .array(
      z.object({
        place: z.string().max(CONCERTINA_PLACE_MAX),
        /** Empty while the host has only set the date. */
        time: z.union([z.iso.time({ precision: -1 }), z.literal("")]),
        /** Only when it is on another day than the event. */
        date: dateSchema.optional(),
      }),
    )
    .max(CONCERTINA_PLACES_MAX)
    .default([]),
  /** What happens at each location (its small line), once the host edits it for the card: until then, the invitation's. An empty one isn't printed; `place` as in `times`. */
  placeLabels: z
    .array(
      z.object({
        place: z.string().max(CONCERTINA_PLACE_MAX),
        label: z.string().max(CONCERTINA_PLACE_LABEL_MAX),
      }),
    )
    .max(CONCERTINA_PLACES_MAX)
    .optional(),
  /** The card's own helpful notes, once the host edits them: until then, the invitation's. An empty one, or one switched off, isn't printed. */
  noteTexts: z.array(concertinaNoteSchema).max(CONCERTINA_NOTES_MAX).optional(),
  /** Whether the dress code's colours are printed under the first. */
  noteColors: z.boolean().default(false),
  /** The schedule's events the host left off the card, by `PaperDay`'s ids. */
  hiddenEvents: z
    .array(z.string().max(CONCERTINA_EVENT_MAX))
    .max(CONCERTINA_EVENTS_MAX)
    .default([]),
  /** The contacts the host left off the card, by `PaperPerson`'s ids. */
  hiddenPeople: z
    .array(z.string().max(CONCERTINA_PERSON_MAX))
    .max(CONCERTINA_PEOPLE_MAX)
    .optional(),
  /** The pages' titles on the card, once the host edits them: until then, the invitation's. */
  scheduleTitle: z.string().max(CONCERTINA_TITLE_MAX).optional(),
  locationTitle: z.string().max(CONCERTINA_TITLE_MAX).optional(),
  contactTitle: z.string().max(CONCERTINA_TITLE_MAX).optional(),
  replyTitle: z.string().max(CONCERTINA_TITLE_MAX).optional(),
});

/**
 * Kept up to date in the same transaction as every reply change, so the
 * dashboard never reads every reply. Replied and invited are worked out.
 */
export const eventCountsSchema = z.object({
  /** People coming. */
  coming: countSchema,
  notComing: countSchema,
  /** Names to sort out with the list on: not on it, or used by more than one reply. */
  needsAttention: countSchema,
  /** Names to sort out with the list off: used by more than one reply. */
  needsAttentionNoList: countSchema,
  /** Pre-loaded names no reply claims, with the list on; nothing waits with it off. */
  waiting: countSchema,
  seatingWarnings: countSchema,
});

/**
 * What the Overview's Replies box shows of the people coming: how many in
 * each age group, with each diet and with each accessibility need, how many said yes to (or answered) each
 * suggested question, and how many answered the host's own questions. Kept
 * beside `counts`, each reply card adding on its own.
 */
export const replySummarySchema = z.object({
  ages: z.record(ageGroupSchema, countSchema),
  diets: z.record(dietNeedSchema, countSchema),
  access: z.record(accessNeedSchema, countSchema),
  /** The replies that said yes. */
  suggested: z.record(suggestedCountIdSchema, countSchema),
});

/** The card's fields, without its cross-field rules: other schemas pick from it. */
/**
 * One step in an event's history. A guest data deletion keeps the coming /
 * not coming totals it had: plain numbers, no one in them.
 */
export const historyEntrySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.enum(["frozen", "reopened"]),
    at: momentSchema,
    by: z.literal("host"),
  }),
  z.object({
    kind: z.literal("dataDeleted"),
    at: momentSchema,
    by: z.enum(["host", "festio"]),
    coming: z.number().int().nonnegative(),
    notComing: z.number().int().nonnegative(),
  }),
]);

export type HistoryEntry = z.infer<typeof historyEntrySchema>;

export const eventFieldsSchema = z.object({
  /** The host's Auth user ID. */
  hostId: idSchema,
  /** The host's side only; never copied into the invitation. */
  title: z.string().trim().min(TITLE_MIN).max(TITLE_MAX),
  /** The invitation's own language, never the host's app locale. */
  language: languageSchema,
  date: dateSchema,
  /** From the host's browser, e.g. `Europe/Bucharest`; every time rule uses it. */
  timeZone: timeZoneSchema,
  /** The host's own closing time. Missing = the day before the event at 00:00. */
  repliesCloseAt: localDateTimeSchema.optional(),
  slug: slugSchema,
  visibility: visibilitySchema,
  /** Stored as typed: the host sees it and it's printed on the card. Only the server reads it. */
  password: z.string().regex(PASSWORD_PATTERN).optional(),
  expectedGuests: z.number().int().positive().max(EXPECTED_GUESTS_MAX),
  /** A guest list is pre-loaded. */
  preloaded: z.boolean(),
  /** What has been bought. Paid for = the template's package is no higher. */
  package: packageSchema,
  /** Missing until the host picks a template. */
  templateId: z.string().min(1).optional(),
  questions: z.array(storedQuestionSchema),
  print: printSettingsSchema.optional(),
  concertina: concertinaSchema.optional(),
  counts: eventCountsSchema,
  summary: replySummarySchema,
  /**
   * Frozen by the host: their note to guests, and when. Stored as null when
   * not frozen, so the nightly job can leave frozen events out of its date
   * query (as `closedAt`).
   */
  frozen: z
    .object({
      message: z.string().trim().max(FREEZE_MESSAGE_MAX),
      at: momentSchema,
    })
    .nullable()
    .default(null),
  /** Its guest data (replies, guest list, seating) is deleted; a reopen clears it. */
  dataDeleted: z.boolean(),
  /** When the guest data went: the nightly job, or the host's Delete guest data before it. */
  dataDeletedAt: momentSchema.optional(),
  /**
   * Closed by the nightly job, `GUEST_DATA_RETENTION_DAYS` after the event:
   * only the keepsake is left, its link blocked. Stored as null until then,
   * so the job can query the open ones.
   */
  closedAt: momentSchema.nullable().default(null),
  /** Closed with a saved invitation: the host's keepsake, until they delete it. */
  invitationKept: z.boolean().default(false),
  /** What happened to the event, oldest first: every freeze, reopen and guest data deletion. */
  history: z.array(historyEntrySchema).default([]),
  version: versionSchema,
  /**
   * Goes up by one with every save that writes or deletes a reply card or
   * changes the list's names (spelling or who is on it), in the same
   * transaction. Not with a `sent` mark, the list switch or a recount.
   */
  dataVersion: versionSchema,
  /**
   * The invitation card's version, set by its save in the same transaction
   * (0 before the first). Read-only views cache the invitation under it.
   */
  invitationVersion: versionSchema,
  createdAt: momentSchema,
});

/** A Protected invitation needs a password; the card and the settings save both check it. */
const needsPassword = (event: { visibility: string; password?: string }) =>
  event.visibility !== "protected" || Boolean(event.password);
const NEEDS_PASSWORD = {
  message: "A Protected invitation needs a password",
  path: ["password"],
};

export const eventSchema = eventFieldsSchema.refine(
  needsPassword,
  NEEDS_PASSWORD,
);

/**
 * What Event settings sends: the fields its form edits, and the card's
 * version it started from. The package, template, questions, counters,
 * freeze and print settings are never in it, so only the server changes them;
 * nor the language, which the invitation editor saves.
 */
export const eventSettingsSchema = eventFieldsSchema
  .pick({
    title: true,
    date: true,
    repliesCloseAt: true,
    slug: true,
    visibility: true,
    password: true,
    expectedGuests: true,
    preloaded: true,
  })
  .extend({ version: versionSchema })
  .refine(needsPassword, NEEDS_PASSWORD);

export type EventDoc = z.infer<typeof eventSchema>;
export type EventSettings = z.infer<typeof eventSettingsSchema>;
export type SuggestedId = z.infer<typeof suggestedIdSchema>;
export type CustomQuestion = z.infer<typeof customQuestionSchema>;
export type StoredQuestion = z.infer<typeof storedQuestionSchema>;
export type QuestionInput = z.infer<typeof questionInputSchema>;
export type QuestionScope = z.infer<typeof questionScopeSchema>;

/** A suggested question with its wording filled in, for the language it is read in. */
export type ResolvedSuggested = {
  id: SuggestedId;
  suggested: true;
  label: string;
  scope: QuestionScope;
  required: boolean;
  archived: boolean;
  answered: boolean;
} & (
  | { kind: "choice"; options: { id: string; label: string }[] }
  | { kind: "yesNo" }
  | { kind: "text" }
  | { kind: "needs"; options: { id: string; label: string }[] }
);

/** A question as most code reads it: stored cards resolved, see `resolveQuestions`. */
export type Question = CustomQuestion | ResolvedSuggested;

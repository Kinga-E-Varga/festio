import { z } from "zod";
import { idSchema, languageSchema, versionSchema } from "@/db/schemas/common";

/**
 * `events/{eventId}/invitation/content` — the invitation's look and text, on
 * its own card so the dashboard never loads it and each editor saves its own.
 */

/** A simple invitation: the host's text by template field ID. */
const simpleCardSchema = z.object({
  kind: z.literal("simple"),
  values: z.record(z.string(), z.string()),
  /** Guests open an envelope first. A card saved before the switch reads as on. */
  envelope: z.boolean().default(true),
  /** How the card comes out of the envelope (`CardOpening`). A card saved before the choice slides out. */
  opening: z.enum(["rise", "slide"]).default("slide"),
});

const listItemSchema = z.record(z.string(), z.string());

/** One section's content: text, a toggle, a list's items or a `groups` field's groups. */
const sectionValuesSchema = z.record(
  z.string(),
  z.union([
    z.string(),
    z.boolean(),
    z.array(listItemSchema),
    z.array(
      z.object({ values: listItemSchema, items: z.array(listItemSchema) }),
    ),
  ]),
);

/** A modular invitation: today's `ModularState`, ids only plus every section's values. */
const modularCardSchema = z.object({
  kind: z.literal("modular"),
  palette: idSchema,
  fontPair: idSchema,
  /** Null = a plain ground. */
  pattern: idSchema.nullable(),
  corners: idSchema,
  envelope: z.boolean(),
  sections: z.array(
    z.object({ section: idSchema, variant: idSchema, on: z.boolean() }),
  ),
  /** Every section's values, on or off. */
  values: z.record(z.string(), sectionValuesSchema),
});

/**
 * A Signature event's other type, as last saved: a simple invitation moved to a modular one (or
 * back) keeps the one it left, so switching back loses nothing. Only the
 * write sets it; it goes when the event closes.
 */
export const keptSchema = z.object({
  templateId: idSchema,
  /** The language its words were written in; an older one has none: the event's stands in. */
  language: languageSchema.optional(),
  card: z.discriminatedUnion("kind", [simpleCardSchema, modularCardSchema]),
});

const saved = { version: versionSchema, kept: keptSchema.optional() };

export const modularInvitationSchema = modularCardSchema.extend(saved);

export const invitationSchema = z.discriminatedUnion("kind", [
  simpleCardSchema.extend(saved),
  modularInvitationSchema,
]);

export type KeptInvitation = z.infer<typeof keptSchema>;

export type InvitationDoc = z.infer<typeof invitationSchema>;

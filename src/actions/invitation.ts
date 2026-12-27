"use server";

import { z } from "zod";
import {
  questionsInputSchema,
  type StoredQuestion,
  type EventDoc,
  type QuestionInput,
} from "@/db/schemas/event";
import { languageSchema } from "@/db/schemas/common";
import {
  invitationSchema,
  keptSchema,
  type InvitationDoc,
  type KeptInvitation,
} from "@/db/schemas/invitation";
import { writeInvitation } from "@/db/writes/invitation";
import { SaveRefused, type SaveError } from "@/db/writes/save";
import { hostSave } from "@/actions/host-save";
import type { Language } from "@/lib/language";
import { packageCovers } from "@/lib/packages";
import { loadTemplate } from "@/templates";
import type { ActionResult } from "@/types/actions";

const saveSchema = z.object({
  card: invitationSchema,
  /** The editor's reply questions, archived ones too; sent by the simple and the modular editor alike. */
  questions: questionsInputSchema.optional(),
  /** The invitation's language, as the editor has it: saved onto the event. */
  language: languageSchema.optional(),
  /** Another template the host moved the invitation to, simple or modular. */
  templateId: z.string().min(1).optional(),
  /** The other type's card as the host left it, unsaved: kept with this one. */
  kept: keptSchema.optional(),
});

/**
 * Saves an invitation editor's card and its reply questions;
 * on success, its new version, the questions as saved and the ones kept
 * against the host's change, and the page is read again. The card must be
 * the kind its template is: the event's, or `templateId`, another one the
 * package covers, which the event then moves to. A simple card keeps only
 * the template's own fields.
 */
export async function saveInvitation(
  eventId: string,
  input: {
    card: InvitationDoc;
    questions?: QuestionInput[];
    language?: Language;
    templateId?: string;
    kept?: KeptInvitation;
  },
): Promise<
  ActionResult<
    { version: number; questions: StoredQuestion[]; kept: string[] },
    SaveError
  >
> {
  return hostSave(
    saveSchema,
    input,
    (hostId, { card: data, questions, language, templateId, kept }) =>
      writeInvitation(
        hostId,
        eventId,
        async (event) => {
          const id = templateId ?? event.templateId;
          const loaded = id ? await loadTemplate(id) : null;
          if (!loaded || loaded.template.kind !== data.kind) {
            throw new SaveRefused("invalid");
          }
          /* Another template only within what the package covers. */
          if (
            id !== event.templateId &&
            !packageCovers(event.package, loaded.template.package)
          ) {
            throw new SaveRefused("invalid");
          }
          if (kept) await refuseKept(kept, event);
          if (data.kind !== "simple" || loaded.template.kind !== "simple") {
            return data;
          }
          const ids = new Set(loaded.template.fields.map(({ id }) => id));
          const values = Object.fromEntries(
            Object.entries(data.values).filter(([id]) => ids.has(id)),
          );
          return { ...data, values };
        },
        { questions, language, templateId, kept },
      ),
  );
}

/** A kept card sent with a save: its template must exist, be of its type and within the package. */
async function refuseKept(
  kept: KeptInvitation,
  event: EventDoc,
): Promise<void> {
  const loaded = await loadTemplate(kept.templateId);
  if (
    !loaded ||
    loaded.template.kind !== kept.card.kind ||
    !packageCovers(event.package, loaded.template.package)
  ) {
    throw new SaveRefused("invalid");
  }
}

"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useToast } from "@/components/dashboard/Toast";
import { useRouter } from "@/i18n/navigation";
import { openDraft } from "@/lib/draft";
import { newId } from "@/lib/id";
import type { Language } from "@/lib/language";
import type { CreateStep, Draft, DraftDetails } from "@/types/draft";
import {
  DraftsUnavailable,
  deleteDraft,
  getDraft,
  listDrafts,
  putDraft,
} from "./draft-store";
import { editorFor } from "./links";

/** What the address asked for. */
export interface CreateStart {
  /** `?draft=`: that draft. */
  draftId?: string;
  /** `?template=`: the template the event goes on with, or a new one starts with. */
  templateId?: string;
  /** `?fix=`, with `?draft=`: a refusal at Checkout, the step it opens and its words. */
  fix?: StepError;
}

/** Why there is no draft to show. */
export type CreateNotice = "noStorage" | "draftGone";

/** A refusal at Checkout that reopened an earlier step: its words, shown there. */
export interface StepError {
  step: CreateStep;
  message: string;
}

/** Puts `?draft=<id>` in the address, no request: Back from the gallery or the editor comes to it. */
function markAddress(id: string) {
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}?draft=${id}`,
  );
}

/**
 * Create's draft, read and written in the browser: loaded from `?draft=`,
 * else the one unfinished event (`openDraft`; older unfinished ones are
 * removed), else none: step 1 makes it. The step Change reopened, and each
 * step's save. `presetId` is the template picked (`?template=`, when it
 * names one): the unfinished event goes on in the editor with it, or a new
 * one starts with it. Events in the cart are opened from there.
 */
export function useCreateDraft(start: CreateStart, presetId?: string) {
  const { draftId, fix } = start;
  const t = useTranslations("Create");
  const router = useRouter();
  const toast = useToast();
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [notice, setNotice] = useState<CreateNotice | null>(null);
  const [opened, setOpened] = useState<CreateStep | null>(fix?.step ?? null);
  const [stepError, setStepError] = useState<StepError | null>(fix ?? null);

  useEffect(() => {
    let live = true;
    const load = draftId
      ? getDraft(draftId).then((found) => {
          if (!live) return;
          if (found) setDraft(found);
          else setNotice("draftGone");
        })
      : listDrafts().then(async (all) => {
          const { open, stale } = openDraft(all);
          /* Left from before one unfinished event at a time: never shown again. */
          await Promise.all(stale.map(({ id }) => deleteDraft(id))).catch(
            () => undefined,
          );
          if (!live || !open) return;
          if (presetId) {
            router.replace(editorFor(open, presetId));
            return;
          }
          setDraft(open);
          markAddress(open.id);
        });
    load
      .catch(() => live && setNotice("noStorage"))
      .finally(() => live && setLoaded(true));
    return () => {
      live = false;
    };
  }, [draftId, presetId, router]);

  /** Opens a done step again; `message` is the refusal that sent the host there. */
  function reopen(step: CreateStep, message?: string) {
    setOpened(step);
    setStepError(message ? { step, message } : null);
  }

  /** Keeps the draft; false (and a toast) when the browser didn't. */
  async function keep(next: Draft): Promise<boolean> {
    try {
      await putDraft(next);
    } catch (error) {
      toast.show(
        t(error instanceof DraftsUnavailable ? "noStorage" : "draftSaveFailed"),
        "error",
      );
      return false;
    }
    setDraft(next);
    setOpened(null);
    setStepError(null);
    return true;
  }

  async function saveWhen(date: string, chosen: Language) {
    const now = Date.now();
    const next: Draft = draft
      ? { ...draft, date, language: chosen }
      : {
          id: newId(),
          date,
          language: chosen,
          templateId: presetId ?? null,
          card: null,
          questions: null,
          photos: {},
          details: { title: "", slug: "", expectedGuests: null },
          createdAt: now,
          updatedAt: now,
        };
    /* Kept: the next step opens here (Choose an invitation, or the template picked). */
    if ((await keep(next)) && !draft) markAddress(next.id);
  }

  /** Step 2's Continue: step 3 opens. */
  async function saveInvitation() {
    if (draft) await keep({ ...draft, invitationDone: true });
  }

  /** The details; the first time, the draft joins the cart (`readyAt`). */
  async function saveDetails(details: DraftDetails) {
    if (draft) {
      await keep({ ...draft, details, readyAt: draft.readyAt ?? Date.now() });
    }
  }

  return {
    loaded,
    draft,
    notice,
    opened,
    stepError,
    toast,
    reopen,
    saveWhen,
    saveInvitation,
    saveDetails,
  };
}

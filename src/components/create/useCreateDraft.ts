"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useToast } from "@/components/dashboard/Toast";
import { useRouter } from "@/i18n/navigation";
import { openDraft } from "@/lib/draft";
import { newId } from "@/lib/id";
import type { Language } from "@/lib/language";
import type { SaveError } from "@/db/writes/save";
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
export type CreateNotice = "noStorage" | "draftGone" | "draftGoneOther";

/** A refusal at Checkout that reopened an earlier step: its words, shown there. */
export interface StepError {
  step: CreateStep;
  message: string;
  /** The refusal itself, so the step shows it under its field. */
  reason?: SaveError;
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
 * removed), else a new one, kept at once (the same for one gone from `?draft=`). The
 * step Change reopened, and each step's save. `presetId` is the template picked (`?template=`, when it
 * names one): the unfinished event goes on in the editor with it, or a new
 * one starts with it. Events in the cart are opened from there.
 */
export function useCreateDraft(start: CreateStart, presetId?: string) {
  const { draftId, fix } = start;
  const t = useTranslations("Create");
  const language = useLocale() as Language;
  const router = useRouter();
  const toast = useToast();
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [notice, setNotice] = useState<CreateNotice | null>(null);
  const [opened, setOpened] = useState<CreateStep | null>(fix?.step ?? null);
  const [stepError, setStepError] = useState<StepError | null>(fix ?? null);

  useEffect(() => {
    let live = true;
    /* The draft to show: on with the template picked in the editor, or here. */
    function show(next: Draft) {
      if (!live) return;
      if (presetId) {
        router.replace(editorFor(next, presetId));
        return;
      }
      setDraft(next);
      markAddress(next.id);
    }
    /* A new event, kept at once: the site's language, its date asked by the editor. */
    async function fresh(): Promise<Draft> {
      const now = Date.now();
      const next: Draft = {
        id: newId(),
        date: "",
        language,
        templateId: presetId ?? null,
        card: null,
        questions: null,
        photos: {},
        details: { title: "", slug: "", expectedGuests: null },
        createdAt: now,
        updatedAt: now,
      };
      await putDraft(next);
      return next;
    }
    const load = draftId
      ? getDraft(draftId).then(async (found) => {
          if (!live) return;
          if (found) {
            setDraft(found);
            return;
          }
          /* Gone: the unfinished event there is, never a newer empty one that would push it out. */
          const { open } = openDraft(await listDrafts());
          if (!live) return;
          setNotice(open ? "draftGoneOther" : "draftGone");
          show(open ?? (await fresh()));
        })
      : listDrafts().then(async (all) => {
          const { open, stale } = openDraft(all);
          /* Left from before one unfinished event at a time: never shown again. */
          await Promise.all(stale.map(({ id }) => deleteDraft(id))).catch(
            () => undefined,
          );
          if (!live) return;
          show(open ?? (await fresh()));
        });
    load
      .catch(() => live && setNotice("noStorage"))
      .finally(() => live && setLoaded(true));
    return () => {
      live = false;
    };
  }, [draftId, presetId, router, language]);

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

  /** Step 2's Continue: step 3 opens. */
  async function saveInvitation() {
    if (draft) await keep({ ...draft, invitationDone: true });
  }

  /** The details and the date; the first time, the draft joins the cart (`readyAt`). */
  async function saveDetails(details: DraftDetails, date: string) {
    if (draft) {
      await keep({
        ...draft,
        details,
        date,
        readyAt: draft.readyAt ?? Date.now(),
      });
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
    saveInvitation,
    saveDetails,
  };
}

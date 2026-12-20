"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { saveInvitation } from "@/actions/invitation";
import { useSaveConfirm } from "@/components/dashboard/SaveConfirm";
import type { useToast } from "@/components/dashboard/Toast";
import type { StoredQuestion } from "@/db/schemas/event";
import type { InvitationDoc, KeptInvitation } from "@/db/schemas/invitation";
import { forgetCarried, keptToSend } from "@/components/editor/carry";
import type { SaveError } from "@/db/writes/save";
import { orFailed } from "@/lib/action";
import type { Language } from "@/lib/language";
import { inputOf } from "@/lib/questions";
import { resolveQuestions } from "@/lib/suggested";
import type { InvitationSaving } from "@/types/dashboard";

/** The questions as the save kept them, and those kept against the host's change. */
export interface SavedQuestions {
  questions: StoredQuestion[];
  kept: string[];
}

/** An invitation card as an editor sends it: the hook adds the version. */
export type UnsavedCard<Card = InvitationDoc> = Card extends unknown
  ? Omit<Card, "version">
  : never;

/**
 * Save for both invitation editors: the confirm while guests can see it (not Hidden, not frozen),
 * one save at a time, the version sent and kept, and the outcome as a
 * toast. Without `saving` (a template's preview) it keeps in memory only.
 * `keep` marks what was sent as saved, even if the host edited on meanwhile;
 * both editors also send their questions and get back the list as
 * saved (none on a preview), and the card as sent. Questions guests
 * answered meanwhile were kept as they were: the toast names them instead
 * of "Saved". `prepare` (the modular editor's photos) runs after the
 * confirm and gives the card to send; a `reason` it throws is the toast.
 */
export function useInvitationSave(
  saving: InvitationSaving | undefined,
  toast: Pick<ReturnType<typeof useToast>, "show">,
  /** The invitation's language as the editor has it: saved with the card, and a kept suggested question is named in it. */
  language: Language,
  /** The template the editor shows: saved too, when the host moved to another. */
  templateId?: string,
) {
  const t = useTranslations("HostEditor");
  const tError = useTranslations("SaveErrors");
  /* The card's version this editor last saw: sent with each save. */
  const [version, setVersion] = useState(saving?.version ?? 0);
  /* A save is out: the ref is the instant guard, the state turns Save off. */
  const busy = useRef(false);
  const [sending, setSending] = useState(false);
  /* Hidden or frozen, guests see no invitation: no confirm. */
  const confirm = useSaveConfirm(
    saving && !saving.frozen ? saving.visibility : "hidden",
    saving?.replied ?? 0,
  );

  function kept<Card extends UnsavedCard>(
    keep: (saved: SavedQuestions | undefined, sent: Card) => void,
    sent: Card,
    saved?: SavedQuestions,
  ) {
    keep(saved, sent);
    const names = (saved ? resolveQuestions(saved.questions, language) : [])
      .filter(({ id }) => saved?.kept.includes(id))
      .map(({ label }) => `“${label}”`)
      .join(", ");
    if (names)
      toast.show(
        t("questionsKept", { names, count: saved?.kept.length ?? 0 }),
        "neutral",
      );
    else toast.show(t("saved"));
  }

  /* A known `SaveErrors` reason thrown by `prepare`, else `failed`. */
  function reasonOf(failure: unknown): SaveError {
    const reason =
      failure !== null && typeof failure === "object" && "reason" in failure
        ? failure.reason
        : null;
    return typeof reason === "string" && tError.has(reason as SaveError)
      ? (reason as SaveError)
      : "failed";
  }

  function save<Card extends UnsavedCard>(
    card: Card,
    keep: (saved: SavedQuestions | undefined, sent: Card) => void,
    questions?: StoredQuestion[],
    prepare?: (card: Card) => Promise<Card>,
  ) {
    if (!saving) {
      kept(keep, card);
      return;
    }
    if (busy.current) return;
    confirm.ask(async () => {
      if (busy.current) return;
      busy.current = true;
      setSending(true);
      let sent = card;
      let keptCard: KeptInvitation | undefined;
      try {
        if (prepare) sent = await prepare(card);
        /* The other type a switch left unsaved: saved with this one, its photos uploaded first. */
        keptCard = await keptToSend(saving.eventId, sent.kind);
      } catch (failure) {
        busy.current = false;
        setSending(false);
        toast.show(tError(reasonOf(failure)), "error");
        return;
      }
      const result = await orFailed(
        saveInvitation(saving.eventId, {
          card: { ...sent, version },
          /* `answered` is the server's to set: never sent. */
          questions: questions?.map(inputOf),
          language,
          templateId,
          kept: keptCard,
        }),
      );
      busy.current = false;
      setSending(false);
      if (!result.success) {
        toast.show(tError(result.error), "error");
        return;
      }
      setVersion(result.data.version);
      forgetCarried(saving.eventId);
      kept(keep, sent, questions ? result.data : undefined);
    });
  }

  return { save, sending, dialog: confirm.dialog };
}

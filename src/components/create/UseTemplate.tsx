"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { getDraft } from "./draft-store";
import { editorFor, flowFor } from "./links";
import { BAR_BUTTON } from "./styles";

interface UseTemplateProps {
  templateId: string;
  /** The draft the host came with (`?draft=`). */
  draftId?: string;
}

/**
 * The template page's Use this template, in its top bar. On a draft the
 * editor opens with this template, bringing what the host changed (the
 * draft moves with the editor's first write); without one, `/create`
 * opens the unfinished event, or starts one, with it.
 */
export function UseTemplate({ templateId, draftId }: UseTemplateProps) {
  const t = useTranslations("Create");
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function use() {
    const create = `/create?template=${templateId}`;
    if (!draftId) {
      router.push(create);
      return;
    }
    setBusy(true);
    const draft = await getDraft(draftId).catch(() => null);
    setBusy(false);
    /* The draft is gone (removed from the cart meanwhile). */
    if (!draft) router.push(create);
    /* Its event is made already, with its template: back to finishing it. */
    else if (draft.eventId) router.push(flowFor(draft.id));
    else router.push(editorFor(draft, templateId));
  }

  return (
    <button type="button" disabled={busy} onClick={use} className={BAR_BUTTON}>
      {t("useTemplate")}
    </button>
  );
}

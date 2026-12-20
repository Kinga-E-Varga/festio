import type { SaveError } from "@/db/writes/save";
import type { CreateStep, Draft } from "@/types/draft";

/** The gallery for a draft, the draft kept on its cards' links. */
export function galleryFor(draft: Pick<Draft, "id">): string {
  return `/templates?draft=${draft.id}`;
}

/** A draft's template in the editor. */
export function editorFor(
  draft: Pick<Draft, "id">,
  templateId: string,
): string {
  return `/templates/${templateId}/edit?draft=${draft.id}`;
}

/** A draft's place in `/create`: where the editor's Quit goes. */
export function flowFor(draftId: string): string {
  return `/create?draft=${draftId}`;
}

/** A refusal at Checkout that an earlier step must fix: that step. */
export const REOPENS: Partial<Record<SaveError, CreateStep>> = {
  slugTaken: "details",
  datePast: "details",
};

/** Create on a draft whose checkout was refused for `reason`: the step to fix opens, with the refusal's words. */
export function fixFor(draftId: string, reason: SaveError): string {
  return `/create?${new URLSearchParams({ draft: draftId, fix: reason })}`;
}

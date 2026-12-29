import {
  ACCESS_KEY,
  AGE_KEY,
  DIET_KEY,
} from "@/components/dashboard/guest-list/labels";
import type { Question } from "@/db/schemas/event";
import type { NeedsAnswer } from "@/db/schemas/reply";
import type { AnswerValue } from "@/types/guests";

/** One message by its key, in the language it is read in. */
export type Translate = (key: string) => string;

export type GuestWords = ReturnType<typeof guestWords>;

/** The suggested questions whose options the dashboard names in the host's language. */
const OPTION_KEYS: Record<string, Record<string, string>> = {
  age: AGE_KEY,
  diet: DIET_KEY,
  accessibility: ACCESS_KEY,
};

/**
 * A question and its answers in the host's language. The form shows a
 * suggested question in the invitation's language; the dashboard and the
 * exported file read it in the host's. A host's own question keeps the
 * wording they wrote. `t` reads `GuestList`, `tSuggested` `Suggested`.
 */
export function guestWords(
  t: Translate,
  tSuggested: Translate,
  locale: string,
) {
  function title(question: Question): string {
    return "suggested" in question ? tSuggested(question.id) : question.label;
  }

  function option(question: Question, id: string): string {
    const keys = "suggested" in question ? OPTION_KEYS[question.id] : undefined;
    if (keys && Object.hasOwn(keys, id)) return t(keys[id]);
    if (question.kind !== "choice" && question.kind !== "needs") return id;
    return question.options.find((entry) => entry.id === id)?.label ?? id;
  }

  /* What the guest wrote for Other is shown; the summary only counts it. */
  function needs(question: Question, answer: NeedsAnswer): string {
    if (answer.needs.length === 0) return t("needsNone");
    const named = answer.needs.map((need) =>
      need === "other" && answer.other ? answer.other : option(question, need),
    );
    return new Intl.ListFormat(locale).format(named);
  }

  /**
   * A choice by its option's wording, a yes/no in words, text as written;
   * one asked and left empty as `skipped`.
   */
  function answer(
    question: Question,
    value: AnswerValue | null,
    skipped: string,
  ): string {
    if (value === null || value === "") return skipped;
    if (typeof value === "boolean")
      return t(value ? "summaryYes" : "summaryNo");
    if (typeof value === "object") return needs(question, value);
    if (question.kind === "choice") return option(question, value);
    return value;
  }

  return { title, option, answer };
}

import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { KeepsakeInvitation } from "@/components/invitation/KeepsakeInvitation";
import { loadMessages } from "@/i18n/messages";
import type { Question } from "@/db/schemas/event";
import type { Language } from "@/lib/language";
import type { CardOpening } from "@/components/envelope/card";
import type { InvitationTemplate, TemplateValues } from "@/types/invitation";
import type { InvitationBasics, ModularDesign } from "@/types/modular";

export type KeepsakeShown =
  | {
      kind: "simple";
      template: InvitationTemplate;
      values: TemplateValues;
      envelope: boolean;
      opening?: CardOpening;
      /** The card, drawn on the server. */
      card: ReactNode;
    }
  | { kind: "modular"; design: ModularDesign; basics: InvitationBasics };

/**
 * A kept invitation, view only: the invitation alone, as guests saw it, in
 * its own language, the reply form shown closed. No bar and no way back:
 * every link to it opens a tab of its own.
 */
export async function KeepsakeView({
  language,
  questions,
  shown,
}: {
  language: Language;
  questions: Question[];
  shown: KeepsakeShown;
}) {
  return (
    <NextIntlClientProvider
      locale={language}
      messages={await loadMessages(language)}
    >
      <KeepsakeInvitation
        language={language}
        questions={questions}
        shown={shown}
      />
    </NextIntlClientProvider>
  );
}

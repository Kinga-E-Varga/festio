import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { KeepsakeInvitation } from "@/components/invitation/KeepsakeInvitation";
import { BAR_LINK, TOP_BAR } from "@/components/dashboard/styles";
import { Icon } from "@/components/icons";
import { loadMessages } from "@/i18n/messages";
import { Link } from "@/i18n/navigation";
import { eventPath } from "@/lib/event";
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
 * A kept invitation, view only: as guests saw it, in its own language, the
 * reply form shown closed; the dark bar above it, in the host's, goes back
 * to the event.
 */
export async function KeepsakeView({
  eventId,
  title,
  language,
  questions,
  shown,
}: {
  eventId: string;
  title: string;
  language: Language;
  questions: Question[];
  shown: KeepsakeShown;
}) {
  const t = await getTranslations("Event");
  return (
    <div className="flex h-dvh flex-col">
      <header className={`${TOP_BAR} bg-primary-900`}>
        <Link
          href={eventPath(eventId)}
          className={`${BAR_LINK} gap-1.5 rounded-full text-secondary-400 hover:text-neutral-100`}
        >
          <Icon name="arrowLeft" className="size-4" strokeWidth={2} />
          {t("backToEvent")}
        </Link>
        <span className="min-w-0 truncate row-face">{title}</span>
      </header>
      <div className="min-h-0 flex-1">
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
      </div>
    </div>
  );
}

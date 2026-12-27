import { useLocale, useTranslations } from "next-intl";
import { templateFacts } from "@/components/create/template-facts";
import type { Language } from "@/lib/language";
import { AboutList } from "./AboutList";
import {
  InviteThing,
  QuestionThing,
  RepliesThing,
  SeatingThing,
  SHOWN_MODULAR,
  SHOWN_SIMPLE,
  SmallThings,
} from "./AboutThings";
import { SECTION_TITLE } from "./styles";

/**
 * The Features page's content (`/features`, where About Festio's Learn more
 * links lead): what Festio does in detail, for those who want it, as a list
 * (`AboutList`), each line opening to one sentence and a thing to look at.
 */
export function Features() {
  const t = useTranslations("Landing.features");
  const language = useLocale() as Language;

  const { pictures } = templateFacts(language);

  const line = (key: string) => ({
    name: t(`${key}.name`),
    text: t(`${key}.text`),
  });

  const lines = [
    {
      ...line("invite"),
      thing: (
        <InviteThing
          modular={pictures[SHOWN_MODULAR]}
          simple={pictures[SHOWN_SIMPLE]}
        />
      ),
    },
    { ...line("questions"), thing: <QuestionThing /> },
    { ...line("replies"), thing: <RepliesThing /> },
    { ...line("seating"), thing: <SeatingThing /> },
    { ...line("more"), thing: <SmallThings /> },
  ];

  return (
    <section className="px-6 pb-section">
      <div className="mx-auto max-w-[1100px]">
        <h1 className={SECTION_TITLE}>{t("title")}</h1>
        <div className="mt-under-title">
          <AboutList lines={lines} />
        </div>
      </div>
    </section>
  );
}

import { useTranslations } from "next-intl";
import { GetStartedCall } from "./GetStartedCall";
import { SECTION_TITLE } from "./styles";

/**
 * Get started, the home page's close after Packages, centred all the way
 * down like the hero: the title in the sections' style, the hero's Create
 * event, then the two monkeys, coming
 * together as the page scrolls (`GetStartedCall`), each a title's room
 * apart (`mt-under-title`).
 */
export function GetStarted() {
  const t = useTranslations("Landing");

  return (
    <section
      aria-labelledby="get-started-title"
      className="flex flex-col items-center px-6 pb-section text-center"
    >
      <h2 id="get-started-title" className={SECTION_TITLE}>
        <span className="block">{t("getStarted.titleStart")}</span>{" "}
        <span className="block">{t("getStarted.titleEnd")}</span>
      </h2>
      <GetStartedCall>{t("start")}</GetStartedCall>
    </section>
  );
}

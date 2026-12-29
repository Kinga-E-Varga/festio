import { useTranslations } from "next-intl";
import { BoxHead } from "@/components/dashboard/BoxHead";
import { ShareFields } from "@/components/dashboard/ShareFields";
import { LINK_TEXT, PAGE_BOX } from "@/components/dashboard/styles";
import { Icon } from "@/components/icons";
import { invitationUrl } from "@/lib/event";
import type { DashboardEvent } from "@/types/dashboard";

/** Who can open the invitation, said in a line, then its link and password, and the page they open. */
export function ShareBox({ event }: { event: DashboardEvent }) {
  const t = useTranslations("Event");
  const tNav = useTranslations("Nav");

  return (
    <section className={PAGE_BOX}>
      <BoxHead title={t("share")} />
      <p className="mb-4 meta-text leading-[1.45]">
        <span className="strong-text">{t(event.visibility)}:</span>{" "}
        {t(`${event.visibility}Short`)}
      </p>
      <ShareFields event={event} className="relative" />
      {/* What the link opens, as a guest sees it. */}
      <p className="mt-4">
        <a
          href={invitationUrl(event)}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1 ${LINK_TEXT}`}
        >
          {tNav("guestView")}
          <Icon name="arrowUpRight" className="size-3.5" strokeWidth={2} />
        </a>
      </p>
    </section>
  );
}

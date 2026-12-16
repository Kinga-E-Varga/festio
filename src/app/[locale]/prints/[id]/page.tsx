import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PrintEditor } from "@/components/print/PrintEditor";
import { eventPath, invitationLink, isReadOnly } from "@/lib/event";
import { invitationValues } from "@/lib/invitation";
import { eventMetadata, openEvent } from "@/db/reads/access";
import { loadInvitation } from "@/db/reads/invitation";
import { loadEventTemplate, loadSimpleTemplate } from "@/templates";

type Props = PageProps<"/[locale]/prints/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return {
    ...(await eventMetadata((await params).id, "print")),
    robots: { index: false, follow: false },
  };
}

/**
 * The printable of one event, on a page of its own — the same shape as the
 * invitation editor, and reached the same way: from the event's card.
 *
 * An event with no design has no printable either, which is the same guard
 * the editor keeps and the same one the card's Print link is gated on.
 */
export default async function PrintPage({ params }: Props) {
  const { id } = await params;

  /* Unknown is not found; deleted goes Home, unless its invitation is kept. */
  const event = await openEvent(id, { archived: "kept" });
  const [{ template }, stored] = await Promise.all([
    loadEventTemplate(event, loadSimpleTemplate),
    loadInvitation(event),
  ]);
  const values = invitationValues(template, event, stored);

  /*
   * The page around the paper is host chrome and stays in the host's locale.
   * What goes *on* the paper does not: a printable always speaks the
   * invitation's own language, so Festio's line on it is fetched in that
   * language rather than read from this route's.
   */
  const t = await getTranslations({
    locale: event.language,
    namespace: "Print",
  });

  return (
    <PrintEditor
      eventId={event.id}
      initial={event.print}
      template={template}
      rsvpMessage={values.rsvpMessage ?? ""}
      link={invitationLink(event)}
      passwordLine={
        event.visibility === "protected" && event.password
          ? t("password", { password: event.password })
          : undefined
      }
      defaultNote={t("defaultNote")}
      backTo={eventPath(event.id)}
      keepsake={isReadOnly(event)}
    />
  );
}

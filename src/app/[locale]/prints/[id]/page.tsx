import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ConcertinaEditor } from "@/components/print/ConcertinaEditor";
import { PrintEditor } from "@/components/print/PrintEditor";
import { paperContent, withGeneric } from "@/lib/concertina";
import {
  eventPath,
  invitationLink,
  invitationUrl,
  isReadOnly,
} from "@/lib/event";
import { invitationValues } from "@/lib/invitation";
import { qrCode } from "@/lib/qr";
import { eventMetadata, openEvent } from "@/db/reads/access";
import { loadInvitation, modularStart } from "@/db/reads/invitation";
import { loadLibrary } from "@/modular";
import { DirectPhotos } from "@/modular/Photo";
import { coverDesign } from "@/modular/state";
import { loadEventTemplate } from "@/templates";

type Props = PageProps<"/[locale]/prints/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return {
    ...(await eventMetadata((await params).id, "print")),
    robots: { index: false, follow: false },
  };
}

/**
 * The printable of one event, on a page of its own — the same shape as the
 * invitation editor, and reached the same way: from the event's card. A
 * simple invitation prints as a card; a Signature one as a concertina card,
 * its cover the invitation's own.
 *
 * An event with no design has no printable either, which is the same guard
 * the editor keeps and the same one the card's Print link is gated on.
 */
export default async function PrintPage({ params }: Props) {
  const { id } = await params;

  /* Unknown is not found; deleted goes Home, unless its invitation is kept. */
  const event = await openEvent(id, { archived: "kept" });
  const [{ template }, stored] = await Promise.all([
    loadEventTemplate(event),
    loadInvitation(event),
  ]);

  /*
   * The page around the paper is host chrome and stays in the host's locale.
   * What goes *on* the paper does not: a printable always speaks the
   * invitation's own language, so Festio's line on it is fetched in that
   * language rather than read from this route's.
   */
  const { language } = event;
  const t = await getTranslations({ locale: language, namespace: "Print" });
  const shared = {
    eventId: event.id,
    link: invitationLink(event),
    qr: qrCode(invitationUrl(event)),
    passwordLine:
      event.visibility === "protected" && event.password
        ? t("password", { password: event.password })
        : undefined,
    backTo: eventPath(event.id),
    keepsake: isReadOnly(event),
  };

  if (template.kind === "modular") {
    const library = loadLibrary();
    const state = modularStart(template, stored, library, language);
    const cover = coverDesign(state, library);
    /* A palette or pair id that names nothing: nothing to draw. */
    if (!cover) notFound();
    const editor = (
      <ConcertinaEditor
        {...shared}
        initial={event.concertina}
        cover={cover}
        content={withGeneric(paperContent(state, library, language), {
          text: t("text"),
          locationTitle: t("locationTitle"),
        })}
        basics={{ date: event.date }}
        language={language}
      />
    );
    /* A closed event's photo is its host's alone: drawn straight, with their cookie. */
    return event.closed ? <DirectPhotos>{editor}</DirectPhotos> : editor;
  }

  return (
    <PrintEditor
      {...shared}
      initial={event.print}
      template={template}
      rsvpMessage={invitationValues(template, event, stored).rsvpMessage ?? ""}
      defaultNote={t("defaultNote")}
    />
  );
}

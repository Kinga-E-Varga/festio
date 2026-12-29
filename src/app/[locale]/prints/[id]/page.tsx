import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConcertinaEditor } from "@/components/print/ConcertinaEditor";
import { PrintEditor } from "@/components/print/PrintEditor";
import { eventMetadata, openEvent } from "@/db/reads/access";
import { loadPrintable } from "@/db/reads/printable";
import { eventPath, isReadOnly } from "@/lib/event";
import { DirectPhotos } from "@/modular/Photo";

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
  const printable = await loadPrintable(event);
  /* A palette or pair id that names nothing: nothing to draw. */
  if (!printable) notFound();
  const shared = {
    eventId: event.id,
    ...printable.way,
    backTo: eventPath(event.id),
    keepsake: isReadOnly(event),
  };

  if (printable.kind === "modular") {
    const editor = (
      <ConcertinaEditor
        {...shared}
        initial={printable.saved}
        cover={printable.cover}
        content={printable.content}
        basics={printable.basics}
        language={printable.language}
      />
    );
    /* A closed event's photo is its host's alone: drawn straight, with their cookie. */
    return event.closed ? <DirectPhotos>{editor}</DirectPhotos> : editor;
  }

  return (
    <PrintEditor
      {...shared}
      initial={printable.settings}
      template={printable.template}
      front={printable.front}
    />
  );
}

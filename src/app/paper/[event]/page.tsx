import { notFound } from "next/navigation";
import { SimplePaper } from "@/components/paper/SimplePaper";
import { StripPaper } from "@/components/paper/StripPaper";
import { loadPaperEvent } from "@/db/reads/paper";
import { loadPrintable } from "@/db/reads/printable";
import { PaperPhotos } from "@/modular/Photo";

/**
 * An event's printable, flat and with its bleed, as the PDF service saves it.
 * Only with that event's pass (`paperPass`): anyone else gets the 404.
 */
export default async function PaperPage({
  params,
  searchParams,
}: PageProps<"/paper/[event]">) {
  const { event: id } = await params;
  const { pass } = await searchParams;
  const key = typeof pass === "string" ? pass : undefined;
  const event = await loadPaperEvent(id, key);
  const printable = event && (await loadPrintable(event));
  if (!printable) notFound();
  return (
    <PaperPhotos pass={key ?? ""}>
      {printable.kind === "modular" ? (
        <StripPaper
          cover={printable.cover}
          content={printable.content}
          basics={printable.basics}
          language={printable.language}
          saved={printable.saved}
          way={printable.way}
        />
      ) : (
        <SimplePaper
          template={printable.template}
          settings={printable.settings}
          front={printable.front}
          way={printable.way}
        />
      )}
    </PaperPhotos>
  );
}

"use client";

import type { CSSProperties } from "react";
import { cardPage, type WayIn } from "@/components/print/card-page";
import { printCover } from "@/components/print/covers";
import { paperVars } from "@/components/print/paper";
import { PaperPage } from "@/components/print/PaperPages";
import { StripCover } from "@/components/print/StripCover";
import { StripMeasure } from "@/components/print/StripMeasure";
import { stripScale, usePaperFits } from "@/components/print/usePaperFits";
import { openConcertina, type PaperContent } from "@/lib/concertina";
import type { Language } from "@/lib/language";
import { fontClasses } from "@/modular/vars";
import type { InvitationBasics, ModularDesign } from "@/types/modular";
import type { ConcertinaSettings } from "@/types/print";
import { Paper, PaperSheet } from "./PaperSheet";
import { usePaperReady } from "./usePaperReady";

/**
 * A Signature card as it is printed: its four pages flat, one under the other
 * on one strip, only the strip's own edges running past the cut. Never the
 * folding preview, which leans and shades its pages for the screen.
 */
export function StripPaper({
  cover,
  content,
  basics,
  language,
  saved,
  way,
}: {
  cover: ModularDesign;
  content: PaperContent;
  basics: InvitationBasics;
  language: Language;
  /** The settings last saved; without them, the start. */
  saved?: ConcertinaSettings;
  way: WayIn;
}) {
  const settings = openConcertina(saved, content);
  const page = cardPage(settings, content, language, basics.date, way);
  const ids = [settings.second, settings.third, settings.last];
  const [measured, fits] = usePaperFits(cover.fontPair.id);
  const scale = { "--paper-scale": stripScale(ids, fits) } as CSSProperties;
  usePaperReady(JSON.stringify(fits));

  return (
    <Paper
      kind="strip"
      style={paperVars(
        cover.palette,
        cover.fontPair,
        settings.tinted,
        printCover(cover).paper,
      )}
      className={fontClasses(cover.fontPair)}
    >
      <PaperSheet>
        <div className="paper-strip">
          <div className="paper-strip-page">
            <div className="strip-face">
              <StripCover
                cover={cover}
                basics={basics}
                language={language}
                tinted={settings.tinted}
              />
            </div>
          </div>
          {ids.map((id) => (
            <div key={id} className="paper-strip-page">
              <div className="strip-face" style={scale}>
                <PaperPage id={id} {...page} />
              </div>
            </div>
          ))}
        </div>
      </PaperSheet>
      <StripMeasure ref={measured} ids={ids} page={page} />
    </Paper>
  );
}

"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { saveConcertina } from "@/actions/event";
import {
  lastChoices,
  missingTimes,
  openConcertina,
  pageProblem,
  type PaperContent,
  type PaperPageId,
  type PaperPageNumber,
  secondChoices,
  settleConcertina,
  thirdChoices,
  withEvent,
  withPerson,
  withPlaceLabel,
  withTime,
} from "@/lib/concertina";
import type { Language } from "@/lib/language";
import type { QrCode } from "@/lib/qr";
import { fontClasses } from "@/modular/vars";
import type { InvitationBasics, ModularDesign } from "@/types/modular";
import type { ConcertinaSettings } from "@/types/print";
import { cardPage } from "./card-page";
import { ConcertinaPanel } from "./ConcertinaPanel";
import { ConcertinaPreview } from "./ConcertinaPreview";
import { printCover } from "./covers";
import { paperVars } from "./paper";
import { PrintFrame } from "./PrintFrame";
import { StripMeasure } from "./StripMeasure";
import { usePaperFits } from "./usePaperFits";

interface ConcertinaEditorProps {
  eventId: string;
  /** The settings last saved; without them, the start (`openConcertina`). */
  initial?: ConcertinaSettings;
  /** The invitation's cover alone (`coverDesign`): page 1, and the palette and fonts of the rest. */
  cover: ModularDesign;
  content: PaperContent;
  basics: InvitationBasics;
  /** The invitation's language: what is on the paper. */
  language: Language;
  /** The guest-facing address, printed on the card. */
  link: string;
  /** The code that opens the invitation. */
  qr: QrCode;
  /** Printed under the link on Protected invitations, in their language. */
  passwordLine?: string;
  /** Where Quit goes: the event's Overview. */
  backTo?: string;
  /** The event takes no saves: export keeps nothing. */
  keepsake?: boolean;
}

/** The print page of a Signature invitation: a concertina card, its cover the print one of the invitation's cover style. */
export function ConcertinaEditor({
  eventId,
  initial,
  cover,
  content,
  basics,
  language,
  link,
  qr,
  passwordLine,
  backTo,
  keepsake = false,
}: ConcertinaEditorProps) {
  const t = useTranslations("ConcertinaPanel");
  const [settings, setSettings] = useState(() =>
    openConcertina(initial, content),
  );
  const page = cardPage(settings, content, language, basics.date, {
    link,
    qr,
    passwordLine,
  });
  /* All that changes what a page holds; the way to the invitation never does here. */
  const [measured, fits] = usePaperFits(
    JSON.stringify({ ...page, qr: undefined }),
  );
  /* Export was tried with a start time missing: the empty fields say so. */
  const [marked, setMarked] = useState(false);
  const [openPage, setOpenPage] = useState<PaperPageNumber | null>(null);

  function change<Key extends keyof ConcertinaSettings>(
    key: Key,
    value: ConcertinaSettings[Key],
  ) {
    setSettings(settleConcertina({ ...settings, [key]: value }, content, fits));
  }

  function refuse() {
    if (missingTimes(settings, content).length > 0) {
      setMarked(true);
      /* The page that holds the locations. */
      setOpenPage(settings.second === "text" ? 3 : 2);
      return t("timesMissing");
    }
    const pages = [
      [2, settings.second],
      [3, settings.third],
      [4, settings.last],
    ] as const;
    for (const [page, id] of pages) {
      const problem = pageProblem(id, settings, content, fits);
      if (!problem) continue;
      setOpenPage(page);
      return problem === "overflows" ? t("pageFull", { page }) : t(problem);
    }
  }

  return (
    <PrintFrame
      eventId={eventId}
      backTo={backTo}
      keepsake={keepsake}
      refuse={refuse}
      settings={settings}
      save={() => saveConcertina(eventId, settings)}
      style={paperVars(
        cover.palette,
        cover.fontPair,
        settings.tinted,
        printCover(cover).paper,
      )}
      className={fontClasses(cover.fontPair)}
      panel={(open, onClose) => (
        <ConcertinaPanel
          settings={settings}
          content={content}
          fits={fits}
          open={open}
          locked={keepsake}
          openPage={openPage}
          onOpenPage={setOpenPage}
          marked={marked}
          eventDate={basics.date}
          onChange={change}
          onEvent={(id, on) =>
            setSettings(withEvent(settings, content, id, on))
          }
          onPerson={(id, on) =>
            setSettings(withPerson(settings, content, id, on))
          }
          onPlaceLabel={(place, label) =>
            setSettings(withPlaceLabel(settings, content, place, label))
          }
          onTime={(place, change) =>
            setSettings(withTime(settings, content, place, change))
          }
          onClose={onClose}
        />
      )}
    >
      <ConcertinaPreview
        cover={cover}
        basics={basics}
        language={language}
        settings={settings}
        page={page}
        fits={fits}
      />
      <StripMeasure ref={measured} ids={offered(content)} page={page} />
    </PrintFrame>
  );
}

/** Every page the host could have on the card. */
function offered(content: PaperContent): PaperPageId[] {
  return [
    ...secondChoices(content, {}),
    ...thirdChoices(content, "location"),
    ...lastChoices(content),
  ].map(({ value }) => value);
}

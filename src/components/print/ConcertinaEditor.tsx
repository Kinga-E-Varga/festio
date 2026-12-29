"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { saveConcertina } from "@/actions/event";
import {
  cardTitles,
  lastChoices,
  missingTimes,
  pageProblem,
  type PaperContent,
  type PaperPageId,
  type PaperPageNumber,
  placeTimes,
  printedContact,
  printedNotes,
  printedPlaces,
  printedSchedule,
  secondChoices,
  settleConcertina,
  startConcertina,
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
import { ConcertinaPanel } from "./ConcertinaPanel";
import { ConcertinaPreview } from "./ConcertinaPreview";
import { printCover } from "./covers";
import { PaperPage } from "./PaperPages";
import { paperVars } from "./paper";
import { PrintFrame } from "./PrintFrame";
import { usePaperFits } from "./usePaperFits";

interface ConcertinaEditorProps {
  eventId: string;
  /** The settings last saved; without them, the start (`startConcertina`). */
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
  /* The host's picks, none until they change something. */
  const [own, setOwn] = useState<ConcertinaSettings | null>(
    initial ? settleConcertina(initial, content) : null,
  );
  const settings = own ?? startConcertina(content);
  const { text } = settings;
  const times = placeTimes(settings, content, language, basics.date);
  const titles = cardTitles(settings, content);
  const schedule = printedSchedule(settings, content);
  const notes = printedNotes(settings, content);
  const contact = printedContact(settings, content);
  const places = printedPlaces(settings, content);
  const [measured, fits] = usePaperFits(
    JSON.stringify([text, places, times, notes, schedule, contact, titles]),
  );
  /* Export was tried with a start time missing: the empty fields say so. */
  const [marked, setMarked] = useState(false);
  const [openPage, setOpenPage] = useState<PaperPageNumber | null>(null);
  const page = {
    content: {
      ...content,
      schedule,
      contact,
      location: { ...content.location, places },
    },
    notes,
    ...titles,
    text,
    times,
    link,
    qr,
    passwordLine,
  };

  function change<Key extends keyof ConcertinaSettings>(
    key: Key,
    value: ConcertinaSettings[Key],
  ) {
    setOwn(settleConcertina({ ...settings, [key]: value }, content, fits));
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
      backTo={backTo}
      keepsake={keepsake}
      refuse={refuse}
      settings={own}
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
          openPage={openPage}
          onOpenPage={setOpenPage}
          marked={marked}
          eventDate={basics.date}
          onChange={change}
          onEvent={(id, on) => setOwn(withEvent(settings, content, id, on))}
          onPerson={(id, on) => setOwn(withPerson(settings, content, id, on))}
          onPlaceLabel={(place, label) =>
            setOwn(withPlaceLabel(settings, content, place, label))
          }
          onTime={(place, change) =>
            setOwn(withTime(settings, content, place, change))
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
      <div ref={measured} aria-hidden="true" className="strip-measure">
        {offered(content).map((id) => (
          <div key={id} data-page={id} className="strip-face">
            <PaperPage id={id} {...page} />
          </div>
        ))}
      </div>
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

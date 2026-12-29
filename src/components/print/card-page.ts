import {
  cardTitles,
  type PaperContent,
  placeTimes,
  printedContact,
  printedNotes,
  printedPlaces,
  printedSchedule,
} from "@/lib/concertina";
import type { Language } from "@/lib/language";
import type { ConcertinaSettings } from "@/types/print";
import type { PaperPageProps } from "./PaperPages";

/** The way to the invitation, on either kind of printable. */
export type WayIn = Pick<PaperPageProps, "link" | "qr" | "passwordLine">;

/**
 * What a Signature card's pages print, by the host's settings: the same for
 * the print page's preview and for the PDF.
 */
export function cardPage(
  settings: ConcertinaSettings,
  content: PaperContent,
  language: Language,
  eventDate: string,
  way: WayIn,
): PaperPageProps {
  return {
    content: {
      ...content,
      schedule: printedSchedule(settings, content),
      contact: printedContact(settings, content),
      location: {
        ...content.location,
        places: printedPlaces(settings, content),
      },
    },
    notes: printedNotes(settings, content),
    ...cardTitles(settings, content),
    text: settings.text,
    times: placeTimes(settings, content, language, eventDate),
    ...way,
  };
}

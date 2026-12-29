import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import type { WayIn } from "@/components/print/card-page";
import { loadInvitation, modularStart } from "@/db/reads/invitation";
import { type PaperContent, paperContent, withGeneric } from "@/lib/concertina";
import { defaultNoteDate, invitationLink, invitationUrl } from "@/lib/event";
import { cardValues, invitationValues } from "@/lib/invitation";
import type { Language } from "@/lib/language";
import { qrCode } from "@/lib/qr";
import { loadLibrary } from "@/modular";
import { coverDesign } from "@/modular/state";
import { loadEventTemplate } from "@/templates";
import type { DashboardEvent } from "@/types/dashboard";
import type { InvitationTemplate } from "@/types/invitation";
import type { InvitationBasics, ModularDesign } from "@/types/modular";
import type { ConcertinaSettings, PrintSettings } from "@/types/print";

/** An event's printable: a Signature invitation's concertina card, or a simple one's. */
export type Printable = { way: WayIn } & (
  | {
      kind: "modular";
      /** The invitation's cover alone (`coverDesign`): page 1, and the palette and fonts of the rest. */
      cover: ModularDesign;
      content: PaperContent;
      basics: InvitationBasics;
      language: Language;
      /** The settings last saved; none until then. */
      saved?: ConcertinaSettings;
    }
  | {
      kind: "simple";
      template: InvitationTemplate;
      /** The template's `Card`, with the event's words. */
      front: ReactNode;
      /** The settings last saved, else what the card starts as. */
      settings: PrintSettings;
    }
);

/**
 * What an event prints, for the print page and the PDF alike; null when its
 * design names a palette or font pair that isn't there. What goes on the
 * paper is in the invitation's own language, never the host's.
 */
export async function loadPrintable(
  event: DashboardEvent,
): Promise<Printable | null> {
  const { language } = event;
  const [loaded, stored, t] = await Promise.all([
    loadEventTemplate(event),
    loadInvitation(event),
    getTranslations({ locale: language, namespace: "Print" }),
  ]);
  const way: WayIn = {
    link: invitationLink(event),
    qr: qrCode(invitationUrl(event)),
    passwordLine:
      event.visibility === "protected" && event.password
        ? t("password", { password: event.password })
        : undefined,
  };

  if (!("Card" in loaded)) {
    const { template } = loaded;
    const library = loadLibrary();
    const state = modularStart(template, stored, library, language);
    const cover = coverDesign(state, library);
    if (!cover) return null;
    return {
      way,
      kind: "modular",
      cover,
      content: withGeneric(paperContent(state, library, language), {
        text: t("text"),
        locationTitle: t("locationTitle"),
      }),
      basics: { date: event.date },
      language,
      saved: event.concertina,
    };
  }

  const { template, Card } = loaded;
  const values = invitationValues(template, event, stored);
  return {
    way,
    kind: "simple",
    template,
    front: <Card values={cardValues(values, language)} />,
    settings: event.print ?? {
      shape: "flat",
      tinted: true,
      headline: values.rsvpMessage ?? "",
      note: t("defaultNote", { date: defaultNoteDate(event, language) }),
    },
  };
}

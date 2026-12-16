import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { ArchivedOverview } from "@/components/dashboard/overview/ArchivedOverview";
import {
  EventOverview,
  type OverviewPreview,
} from "@/components/dashboard/EventOverview";
import { PreviewActions } from "@/components/dashboard/overview/EventBox";
import { DirectPhotos } from "@/modular/Photo";
import {
  ModularPreview,
  SimplePreview,
} from "@/components/dashboard/overview/InvitationPreview";
import { EventCreatedToast } from "@/components/dashboard/EventCreatedToast";
import { eventTodos } from "@/components/dashboard/notices";
import { loadEventReplies } from "@/db/reads/activity";
import { loadShownInvitation, modularStart } from "@/db/reads/invitation";
import { isReadOnly } from "@/lib/event";
import { cardValues, invitationValues } from "@/lib/invitation";
import { loadLibrary } from "@/modular";
import { loadTemplate } from "@/templates";
import type { DashboardEvent } from "@/types/dashboard";
import { eventMetadata, openEvent } from "@/db/reads/access";
import { loadHostLogin } from "@/db/reads/host";

type Props = PageProps<"/[locale]/dashboard/events/[id]">;

/** The latest replies the Overview shows; the side panel and the guest list hold the rest. */
const LATEST = 5;

export async function generateMetadata({ params }: Props) {
  return eventMetadata((await params).id);
}

/**
 * The invitation as guests see it, drawn live and shrunk, with `corner` on it
 * (Edit, or View on a kept one, and for a card Print), and whether it is a
 * simple card (`simple`); none before a design is picked.
 */
async function invitationPreview(
  event: DashboardEvent,
  corner: (simple: boolean) => ReactNode,
): Promise<(OverviewPreview & { simple: boolean }) | null> {
  if (!event.templateId) return null;
  const [loaded, stored, t] = await Promise.all([
    loadTemplate(event.templateId),
    loadShownInvitation(event),
    getTranslations("Event"),
  ]);
  if (!loaded) return null;
  const label = t("previewAlt", { title: event.title });
  const { language } = event;

  /* Only a simple template file has a card of its own. */
  if (!("Card" in loaded)) {
    const library = loadLibrary();
    return {
      picture: (
        <ModularPreview
          library={library}
          state={modularStart(loaded.template, stored, library, language)}
          basics={{ date: event.date }}
          language={language}
          label={label}
          corner={corner(false)}
        />
      ),
      simple: false,
    };
  }
  const { template, Card } = loaded;
  const values = invitationValues(template, event, stored);
  return {
    picture: (
      <SimplePreview template={template} label={label} corner={corner(true)}>
        <Card values={cardValues(values, language)} />
      </SimplePreview>
    ),
    simple: true,
  };
}

/** A closed event: its keepsake Overview, its invitation view only. */
async function archivedPage(event: DashboardEvent) {
  const [login, preview] = await Promise.all([
    loadHostLogin(),
    event.invitationKept
      ? invitationPreview(event, (simple) => (
          <PreviewActions event={event} printable={simple} keepsake />
        ))
      : null,
  ]);
  return (
    <ArchivedOverview
      event={event}
      login={login}
      picture={
        /* Its photos are the host's alone now: drawn straight, with their cookie. */
        preview ? <DirectPhotos>{preview.picture}</DirectPhotos> : null
      }
    />
  );
}

export default async function EventOverviewPage({ params }: Props) {
  const event = await openEvent((await params).id, { archived: "any" });
  if (event.closed) return archivedPage(event);
  const [latest, preview] = await Promise.all([
    loadEventReplies(event, LATEST),
    invitationPreview(event, (simple) => (
      <PreviewActions
        event={event}
        printable={simple}
        keepsake={isReadOnly(event)}
      />
    )),
  ]);

  return (
    <>
      <EventCreatedToast />
      <EventOverview
        event={event}
        todos={eventTodos(event)}
        latest={latest}
        preview={preview}
      />
    </>
  );
}

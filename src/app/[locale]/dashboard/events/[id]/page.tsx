import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { ArchivedOverview } from "@/components/dashboard/overview/ArchivedOverview";
import { EventOverview } from "@/components/dashboard/EventOverview";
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
import { cardValues, invitationValues } from "@/lib/invitation";
import { loadLibrary } from "@/modular";
import { loadEventTemplate } from "@/templates";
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
 * The invitation as guests see it, drawn live and shrunk, with its links on
 * it (`PreviewActions`).
 */
async function invitationPreview(event: DashboardEvent): Promise<ReactNode> {
  const [loaded, stored, t] = await Promise.all([
    loadEventTemplate(event),
    loadShownInvitation(event),
    getTranslations("Event"),
  ]);
  const label = t("previewAlt", { title: event.title });
  const { language } = event;
  const corner = <PreviewActions event={event} />;

  /* Only a simple template file has a card of its own. */
  if (!("Card" in loaded)) {
    const library = loadLibrary();
    return (
      <ModularPreview
        library={library}
        state={modularStart(loaded.template, stored, library, language)}
        basics={{ date: event.date }}
        language={language}
        label={label}
        corner={corner}
      />
    );
  }
  const { template, Card } = loaded;
  const values = invitationValues(template, event, stored);
  return (
    <SimplePreview template={template} label={label} corner={corner}>
      <Card values={cardValues(values, language)} />
    </SimplePreview>
  );
}

/** A closed event: its keepsake Overview, its invitation view only. */
async function archivedPage(event: DashboardEvent) {
  const [login, picture] = await Promise.all([
    loadHostLogin(),
    invitationPreview(event),
  ]);
  return (
    <ArchivedOverview
      event={event}
      login={login}
      picture={
        /* Its photos are the host's alone now: drawn straight, with their cookie. */
        <DirectPhotos>{picture}</DirectPhotos>
      }
    />
  );
}

export default async function EventOverviewPage({ params }: Props) {
  const event = await openEvent((await params).id, { archived: true });
  if (event.closed) return archivedPage(event);
  const [latest, picture] = await Promise.all([
    loadEventReplies(event, LATEST),
    invitationPreview(event),
  ]);

  return (
    <>
      <EventCreatedToast />
      <EventOverview
        event={event}
        todos={eventTodos(event)}
        latest={latest}
        picture={picture}
      />
    </>
  );
}

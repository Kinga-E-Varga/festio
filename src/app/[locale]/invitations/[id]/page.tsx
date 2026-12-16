import { eventPath, isReadOnly } from "@/lib/event";
import type { Metadata } from "next";
import { HostInvitationEditor } from "@/components/invitation/HostInvitationEditor";
import { ModularEditor } from "@/components/modular/ModularEditor";
import { eventMetadata, openEvent } from "@/db/reads/access";
import { loadInvitation, modularStart } from "@/db/reads/invitation";
import { loadMessages } from "@/i18n/messages";
import { notFound } from "next/navigation";
import {
  KeepsakeView,
  type KeepsakeShown,
} from "@/components/invitation/KeepsakeView";
import { cardValues, invitationValues } from "@/lib/invitation";
import { resolveQuestions } from "@/lib/suggested";
import { guestDesign, resolveDesign } from "@/modular/state";
import type { DashboardEvent } from "@/types/dashboard";
import { loadLibrary } from "@/modular";
import { loadEventTemplate, loadTemplate } from "@/templates";

type Props = PageProps<"/[locale]/invitations/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return {
    ...(await eventMetadata((await params).id, "invitation")),
    robots: { index: false, follow: false },
  };
}

/** A past or kept invitation: view only, as guests saw it, never the editor. */
async function keepsakePage(event: DashboardEvent) {
  const [loaded, stored] = await Promise.all([
    loadEventTemplate(event, loadTemplate),
    loadInvitation(event),
  ]);
  const { language } = event;
  let shown: KeepsakeShown;
  if ("Card" in loaded) {
    const { template, Card } = loaded;
    const values = invitationValues(template, event, stored);
    shown = {
      kind: "simple",
      template,
      values,
      envelope: stored?.kind === "simple" ? stored.envelope : true,
      opening: stored?.kind === "simple" ? stored.opening : undefined,
      card: <Card values={cardValues(values, language)} />,
    };
  } else {
    const library = loadLibrary();
    const design = resolveDesign(
      modularStart(loaded.template, stored, library, language),
      library,
    );
    /* A palette or pair id that names nothing: nothing to draw. */
    if (!design) notFound();
    shown = {
      kind: "modular",
      design: guestDesign(design),
      basics: { date: event.date },
    };
  }
  return (
    <KeepsakeView
      eventId={event.id}
      title={event.title}
      language={language}
      questions={resolveQuestions(event.questions, language)}
      shown={shown}
    />
  );
}

/** The host's view of their own invitation — the guest page, plus controls. */
export default async function HostInvitationPage({ params }: Props) {
  const { id } = await params;

  /* Unknown is not found; deleted goes Home, unless its invitation is kept. */
  const event = await openEvent(id, { archived: "kept" });
  /* Past (unless frozen) or closed: view only. */
  if (isReadOnly(event)) return keepsakePage(event);
  const [{ template }, stored] = await Promise.all([
    loadEventTemplate(event, loadTemplate),
    loadInvitation(event),
  ]);

  /*
   * The host is looking at the guest page, so the reply panel and the date
   * are in the invitation's language — not the locale this route is under.
   * The editor draws the guest page in this catalog and keeps its own
   * chrome in the host's.
   */
  const { language } = event;
  const saving = {
    eventId: event.id,
    version: stored?.version ?? 0,
    visibility: event.visibility,
    frozen: event.frozen ?? false,
    replied: event.rsvp.replied,
  };

  if (template.kind === "modular") {
    const library = loadLibrary();
    return (
      <ModularEditor
        library={library}
        initial={modularStart(template, stored, library, language)}
        templateId={template.id}
        basics={{ date: event.date }}
        language={language}
        saving={saving}
        questions={event.questions}
      />
    );
  }

  return (
    <HostInvitationEditor
      template={template}
      initial={invitationValues(template, event, stored)}
      initialEnvelope={stored?.kind === "simple" ? stored.envelope : true}
      initialOpening={stored?.kind === "simple" ? stored.opening : undefined}
      language={language}
      guestMessages={await loadMessages(language)}
      backTo={eventPath(event.id)}
      saving={saving}
      questions={event.questions}
    />
  );
}

import { cache, type ReactNode } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { MissingPage } from "@/components/MissingPage";
import { CancelledNotice } from "@/components/invitation/CancelledNotice";
import { Invitation } from "@/components/invitation/Invitation";
import { InviteNotice } from "@/components/invitation/InviteNotice";
import { PasswordGate } from "@/components/invitation/PasswordGate";
import {
  type NoticeLook,
  simpleNoticeLook,
} from "@/components/invitation/notice-look";
import { ModularInvitation } from "@/components/modular/ModularInvitation";
import { modularNoticeLook } from "@/components/modular/notice-look";
import { sendReply } from "@/actions/guest";
import { repliesPaused, replyWindow } from "@/lib/event";
import { resolveQuestions } from "@/lib/suggested";
import { cardValues, invitationValues } from "@/lib/invitation";
import { linkGone, loadEventBySlug } from "@/db/reads/events";
import { loadShownInvitation, modularStart } from "@/db/reads/invitation";
import { loadLibrary } from "@/modular";
import { guestDesign, resolveDesign } from "@/modular/state";
import { isUnlocked } from "@/db/reads/unlock";
import { loadEventTemplate, loadTemplate } from "@/templates";
import type { DashboardEvent } from "@/types/dashboard";
import type { SimpleTemplateModule } from "@/types/invitation";
import type { ModularTemplate } from "@/types/modular";

type Props = PageProps<"/invite/[invite]">;

/** The event a guest may see at this link: none for an unknown or Hidden one. */
async function guestEvent(invite: string): Promise<DashboardEvent | null> {
  const event = await loadEventBySlug(invite);
  return event && event.visibility !== "hidden" ? event : null;
}

/** Whether this browser may see the event's own words: Public, or Protected with the password typed. Once per request. */
const mayRead = cache(async (event: DashboardEvent): Promise<boolean> => {
  return event.visibility !== "protected" || isUnlocked(event);
});

/**
 * An invitation is reachable only by its link and must never be indexed.
 * Link previews always say "You're invited", in the invitation's language,
 * so a forwarded Protected link gives nothing away; so does its tab, until
 * the password is typed.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const robots = { index: false, follow: false };
  const event = await guestEvent((await params).invite);
  if (!event) return { robots };
  const t = await getTranslations({
    locale: event.language,
    namespace: "Meta",
  });
  const invited = t("invited");
  return {
    robots,
    title: (await mayRead(event)) ? event.title : invited,
    openGraph: { title: invited },
  };
}

/**
 * What an event's link draws, by its template's kind: the look of the pages
 * standing in for it (the password, a cancel), and the invitation itself,
 * drawn only once it may be read.
 */
interface Shown {
  look: NoticeLook;
  invitation: () => Promise<ReactNode>;
}

/** The reply's part, the same for both kinds. */
function replyProps(event: DashboardEvent, invite: string) {
  return {
    repliesPaused: repliesPaused(event) || replyWindow(event) === "closed",
    onSubmit: sendReply.bind(null, invite),
    questions: resolveQuestions(event.questions, event.language),
  };
}

/**
 * A simple invitation: its look is the template's, so the card is read only
 * once the invitation is shown.
 */
function simpleShown(
  { template, Card }: SimpleTemplateModule,
  event: DashboardEvent,
  invite: string,
): Shown {
  return {
    look: simpleNoticeLook(template),
    invitation: async () => {
      const stored = await loadShownInvitation(event);
      const values = invitationValues(template, event, stored);
      /* The date a guest reads is written in the invitation's own language. */
      const { language } = event;
      return (
        <Invitation
          template={template}
          values={values}
          {...replyProps(event, invite)}
          /* The host's saved switch, on for a card never saved. */
          envelope={stored?.kind === "simple" ? stored.envelope : true}
          opening={stored?.kind === "simple" ? stored.opening : undefined}
        >
          <Card values={cardValues(values, language)} />
        </Invitation>
      );
    },
  };
}

/**
 * A modular invitation: the host's palette, fonts, pattern and corners are
 * on its card, so the card is read first, even for the password page; that
 * page gets the look alone. The design is resolved here, and the browser
 * gets only what the page shows (`guestDesign`).
 */
async function modularShown(
  template: ModularTemplate,
  event: DashboardEvent,
  invite: string,
): Promise<Shown> {
  const { language } = event;
  const library = loadLibrary();
  const stored = await loadShownInvitation(event);
  const design = resolveDesign(
    modularStart(template, stored, library, language),
    library,
  );
  /* A palette or pair id that names nothing: nothing to draw. */
  if (!design) notFound();
  const { onSubmit, ...reply } = replyProps(event, invite);
  return {
    look: modularNoticeLook(design),
    invitation: async () => (
      <main className="h-dvh">
        <ModularInvitation
          design={guestDesign(design)}
          basics={{ date: event.date }}
          language={language}
          onRsvp={onSubmit}
          {...reply}
        />
      </main>
    ),
  };
}

export default async function InvitationPage({ params }: Props) {
  const { invite } = await params;

  const event = await guestEvent(invite);
  /* Its link's card is already read, so this costs a read only for a blocked link. */
  if (!event && (await linkGone(invite))) return <MissingPage kind="gone" />;
  if (!event) notFound();
  /* The password check is the cookie alone. */
  const [loaded, readable] = await Promise.all([
    loadEventTemplate(event, loadTemplate),
    mayRead(event),
  ]);
  const { look, invitation } =
    "Card" in loaded
      ? simpleShown(loaded, event, invite)
      : await modularShown(loaded.template, event, invite);

  /* Protected first, even once cancelled: the host's message is for the guests who hold the card. */
  if (!readable) {
    return (
      <InviteNotice look={look}>
        <PasswordGate slug={invite} skin={look.skin} />
      </InviteNotice>
    );
  }
  if (event.cancelled) {
    return <CancelledNotice look={look} message={event.cancelMessage} />;
  }
  return invitation();
}

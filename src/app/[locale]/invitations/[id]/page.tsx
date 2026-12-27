import { eventPath, isReadOnly } from "@/lib/event";
import type { Metadata } from "next";
import { HostInvitationEditor } from "@/components/invitation/HostInvitationEditor";
import { ModularEditor } from "@/components/modular/ModularEditor";
import { eventMetadata, openEvent } from "@/db/reads/access";
import { loadInvitation, modularStart } from "@/db/reads/invitation";
import { loadGuestCatalogs } from "@/i18n/messages";
import { notFound } from "next/navigation";
import {
  KeepsakeView,
  type KeepsakeShown,
} from "@/components/invitation/KeepsakeView";
import { getLocale } from "next-intl/server";
import { templateFacts } from "@/components/create/template-facts";
import { PackageUpgrades } from "@/components/editor/PackageUpgrades";
import { ownValues } from "@/lib/draft";
import {
  cardValues,
  fallbackValues,
  invitationValues,
  switchCardLanguage,
} from "@/lib/invitation";
import type { Language } from "@/lib/language";
import { packageCovers } from "@/lib/packages";
import type { InvitationDoc } from "@/db/schemas/invitation";
import type { InvitationTemplate } from "@/types/invitation";
import type { ModularState, ModularTemplate } from "@/types/modular";
import { resolveQuestions } from "@/lib/suggested";
import {
  applyTemplate,
  guestDesign,
  initialState,
  resolveDesign,
  switchModularLanguage,
} from "@/modular/state";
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
export default async function HostInvitationPage({
  params,
  searchParams,
}: Props) {
  const [{ id }, query, locale] = await Promise.all([
    params,
    searchParams,
    getLocale(),
  ]);

  /* Unknown is not found; deleted goes Home, unless its invitation is kept. */
  const event = await openEvent(id, { archived: "kept" });
  /* Past (unless frozen) or closed: view only. */
  if (isReadOnly(event)) return keepsakePage(event);
  const [{ template: saved }, stored] = await Promise.all([
    loadEventTemplate(event, loadTemplate),
    loadInvitation(event),
  ]);
  /* Another template picked in the Design tab (`?template=`), when the package covers it: unsaved until Save. */
  const wanted = typeof query.template === "string" ? query.template : null;
  const picked =
    wanted && wanted !== saved.id ? await loadTemplate(wanted) : null;
  const template =
    picked && packageCovers(event.package, picked.template.package)
      ? picked.template
      : saved;

  /*
   * The host is looking at the guest page, so the reply panel and the date
   * are in the invitation's language — not the locale this route is under.
   * The editor draws the guest page in that language's catalog (every one is
   * sent: the Language tab may change it) and keeps its own chrome in the
   * host's.
   */
  const { language } = event;
  const saving = {
    eventId: event.id,
    version: stored?.version ?? 0,
    visibility: event.visibility,
    frozen: event.frozen ?? false,
    replied: event.rsvp.replied,
    package: event.package,
    templateId: saved.id,
  };
  /* The Design tab's Type: the templates its package covers; a simple invitation whose package doesn't cover Signature shows the packages above it. */
  const facts = templateFacts(locale as Language);
  const typeChoice = {
    templates: Object.fromEntries(
      Object.entries(facts.templates).filter(([, each]) =>
        packageCovers(event.package, each.package),
      ),
    ),
    pictures: facts.pictures,
    owned: event.package,
    upgrade:
      template.kind === "simple" &&
      !packageCovers(event.package, "signature") &&
      !saving.frozen ? (
        <PackageUpgrades saving={saving} />
      ) : null,
  };

  /* Where the editor starts: the saved card of this type, or the one it keeps of it. */
  const from = await startingCard(saved, stored, template.kind, language);

  if (template.kind === "modular") {
    const library = loadLibrary();
    let initial: ModularState;
    if (from?.template.kind === "modular") {
      initial = switchModularLanguage(
        modularStart(from.template, from.card, library, from.language),
        from.template,
        library,
        from.language,
        language,
      );
      /* Moved to another modular template: the host's own values go with it. */
      if (template.id !== from.template.id) {
        initial = applyTemplate(
          initial,
          from.template,
          template,
          library,
          language,
        );
      }
    } else {
      /* A modular invitation never made: its own samples; the envelope switch carries. */
      initial = {
        ...initialState(template, library, language),
        envelope: stored?.envelope ?? true,
      };
    }
    return (
      <ModularEditor
        /* One editor for every modular template: a save that moves to another never restarts it. */
        key="modular"
        library={library}
        initial={initial}
        templateId={template.id}
        basics={{ date: event.date }}
        language={language}
        guestCatalogs={await loadGuestCatalogs()}
        saving={saving}
        questions={event.questions}
        typeChoice={typeChoice}
      />
    );
  }

  /* Moved from another simple template: only the words its host changed go with it. A simple invitation never made: this one's samples. */
  const own =
    from?.card.kind === "simple" && from.template.kind === "simple"
      ? {
          ...from.card,
          values:
            template.id === from.template.id
              ? switchCardLanguage(
                  from.template.fields,
                  from.card.values,
                  from.language,
                  language,
                )
              : ownValues(
                  from.card.values,
                  fallbackValues(from.template, from.language),
                ),
        }
      : null;

  return (
    <HostInvitationEditor
      key={template.id}
      template={template}
      initial={invitationValues(template, event, own)}
      initialEnvelope={stored?.envelope ?? true}
      initialOpening={own?.opening}
      language={language}
      guestCatalogs={await loadGuestCatalogs()}
      backTo={eventPath(event.id)}
      saving={saving}
      questions={event.questions}
      typeChoice={typeChoice}
    />
  );
}

/**
 * The card an editor of `kind` starts from, with its template: the saved
 * one when it is of that kind, else the other type a Signature event keeps
 * (`kept`), else none; and the language its words are in.
 */
type AnyTemplate = InvitationTemplate | ModularTemplate;

async function startingCard(
  saved: AnyTemplate,
  stored: InvitationDoc | null,
  kind: AnyTemplate["kind"],
  language: Language,
): Promise<{
  template: AnyTemplate;
  card: InvitationDoc;
  language: Language;
} | null> {
  if (stored?.kind === kind) return { template: saved, card: stored, language };
  const kept = stored?.kept;
  if (kept?.card.kind !== kind) return null;
  const loaded = await loadTemplate(kept.templateId);
  if (loaded?.template.kind !== kind) return null;
  return {
    template: loaded.template,
    language: kept.language ?? language,
    card: { ...kept.card, version: stored?.version ?? 0 },
  };
}

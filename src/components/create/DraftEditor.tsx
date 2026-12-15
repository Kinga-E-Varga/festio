"use client";

import {
  type AbstractIntlMessages,
  useLocale,
  useTranslations,
} from "next-intl";
import { HostInvitationEditor } from "@/components/invitation/HostInvitationEditor";
import { ModularEditor } from "@/components/modular/ModularEditor";
import { ownValues } from "@/lib/draft";
import { invitationValues } from "@/lib/invitation";
import type { Language } from "@/lib/language";
import { DEFAULT_QUESTIONS } from "@/lib/suggested";
import { applyTemplate, initialState } from "@/modular/state";
import type { InvitationDoc } from "@/db/schemas/invitation";
import type { InvitationTemplate } from "@/types/invitation";
import type { Draft } from "@/types/draft";
import type { ModularLibrary, ModularState } from "@/types/modular";
import { galleryFor } from "./links";
import { useDraftEditing } from "./useDraftEditing";

type DraftEditorProps = { draftId: string } & (
  | { kind: "modular"; templateId: string; library: ModularLibrary }
  | {
      kind: "simple";
      template: InvitationTemplate;
      /** Each language's guest namespaces: the reply panel speaks the draft's. */
      guestCatalogs: Record<Language, AbstractIntlMessages>;
      /** Every Card template's sample words by id, then language. */
      samples: Record<
        string,
        Partial<Record<Language, Record<string, string>>>
      >;
    }
);

/**
 * A template's editor on a draft kept in this browser: drawn once the draft
 * is read, from its card when the host has edited it, else from the
 * template, in the draft's language and with its date. A draft made on
 * another template brings what its host changed (words, photos, the
 * envelope, the reply questions); the rest is this template's own.
 */
export function DraftEditor(props: DraftEditorProps) {
  const templateId =
    props.kind === "modular" ? props.templateId : props.template.id;
  const { draft, editing, moveTo } = useDraftEditing(props.draftId, templateId);
  const hostLocale = useLocale();
  const tCreate = useTranslations("Create");

  if (!draft || !editing) return <EditorSkeleton />;

  const { language, date, card } = draft;
  const questions = draft.questions ?? DEFAULT_QUESTIONS;
  /* The template the card was made on, when it isn't this one. */
  const from = draft.templateId !== templateId ? draft.templateId : null;

  if (props.kind === "simple") {
    const { template } = props;
    return (
      <HostInvitationEditor
        template={template}
        /* The date is the draft's, as a guest page's is the event's. */
        initial={invitationValues(
          template,
          { date, language },
          simpleCard(card, from ? props.samples[from]?.[language] : null),
        )}
        initialEnvelope={card?.envelope}
        initialOpening={card?.kind === "simple" ? card.opening : undefined}
        language={language}
        guestMessages={
          language === hostLocale ? undefined : props.guestCatalogs[language]
        }
        questions={questions}
        draft={editing}
        backTo={galleryFor(draft)}
        backLabel={tCreate("back")}
        moreTemplates={galleryFor(draft)}
      />
    );
  }

  const { library } = props;
  const template = library.templates.find(({ id }) => id === templateId);
  let initial: ModularState | null = null;
  if (card?.kind === "modular") {
    const { palette, fontPair, pattern, corners, envelope, sections, values } =
      card;
    initial = {
      palette,
      fontPair,
      pattern,
      corners,
      envelope,
      sections,
      values,
    };
    if (from && template) {
      const before = library.templates.find(({ id }) => id === from);
      initial = applyTemplate(initial, before, template, library, language);
    }
  } else if (template) {
    initial = initialState(template, library, language);
    /* A Card's words don't fit a Website; its envelope switch does. */
    if (card) initial = { ...initial, envelope: card.envelope };
  }
  if (!initial) return <EditorSkeleton />;

  return (
    <ModularEditor
      library={library}
      initial={initial}
      templateId={templateId}
      basics={{ date }}
      language={language}
      questions={questions}
      draft={editing}
      backTo={galleryFor(draft)}
      backLabel={tCreate("back")}
      moreTemplates={galleryFor(draft)}
      /* Switched on screen: the draft's next write takes it, the address follows for a reload. */
      onTemplate={moveTo}
    />
  );
}

/**
 * A simple card as the editor starts from it. Made on another Card
 * (`samples` are that template's), only the words its host changed go on;
 * matching fields carry them, the rest are this template's samples.
 */
function simpleCard(
  card: Draft["card"],
  samples: Record<string, string> | null | undefined,
): InvitationDoc | null {
  if (card?.kind !== "simple") return null;
  const values = samples ? ownValues(card.values, samples) : card.values;
  return { ...card, values, version: 0 };
}

/** The editor's place while the draft is read: the page, and the strip at its edge. */
function EditorSkeleton() {
  return (
    <div aria-busy="true" className="flex h-dvh flex-col invite:flex-row">
      <div className="h-topbar shrink-0 border-b border-neutral-300 bg-neutral-125 invite:hidden" />
      <div className="flex-1 animate-pulse bg-neutral-200" />
      <div className="hidden w-strip shrink-0 border-l border-neutral-300 bg-neutral-125 invite:block" />
    </div>
  );
}

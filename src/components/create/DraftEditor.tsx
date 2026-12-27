"use client";

import { type AbstractIntlMessages, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { Dialog } from "@/components/dashboard/Dialog";
import { HostInvitationEditor } from "@/components/invitation/HostInvitationEditor";
import { ModularEditor } from "@/components/modular/ModularEditor";
import { ownCard, ownValues } from "@/lib/draft";
import { invitationValues, switchCardLanguage } from "@/lib/invitation";
import type { Language } from "@/lib/language";
import { DEFAULT_QUESTIONS } from "@/lib/suggested";
import {
  applyTemplate,
  initialState,
  switchModularLanguage,
} from "@/modular/state";
import type { InvitationDoc } from "@/db/schemas/invitation";
import type { InvitationTemplate } from "@/types/invitation";
import type { CreateTemplate, KeptCard } from "@/types/draft";
import type { ModularLibrary, ModularState } from "@/types/modular";
import { galleryFor } from "./links";
import { useDraftEditing } from "./useDraftEditing";
import { WhenStep } from "./WhenStep";
import { browserZone, tomorrowIn } from "./zone";

type DraftEditorProps = {
  draftId: string;
  /** Every template's facts and small picture, for the Design tab's Type. */
  templates: Record<string, CreateTemplate>;
  pictures: Record<string, ReactNode>;
  /** Each language's guest namespaces: the preview speaks the draft's. */
  guestCatalogs: Record<Language, AbstractIntlMessages>;
} & (
  | { kind: "modular"; templateId: string; library: ModularLibrary }
  | {
      kind: "simple";
      template: InvitationTemplate;
      /** Every simple template's sample words by id, then language. */
      samples: Record<
        string,
        Partial<Record<Language, Record<string, string>>>
      >;
    }
);

/**
 * A template's editor on a draft kept in this browser: drawn once the draft
 * is read, under a first card asking for the date and the language while
 * it has no date, from its card when the host has edited it, else from the
 * template, in the draft's language and with its date. A draft made on
 * another template brings what its host changed (words, photos, the
 * envelope, the reply questions); the rest is this template's own.
 */
export function DraftEditor(props: DraftEditorProps) {
  const templateId =
    props.kind === "modular" ? props.templateId : props.template.id;
  const { draft, editing, moveTo, begin, switchTo } = useDraftEditing(
    props.draftId,
    templateId,
  );
  const tCreate = useTranslations("Create");
  const [zone] = useState(browserZone);

  if (!draft || !editing) return <EditorSkeleton />;

  const { language, card } = draft;
  /* No date yet: the first card asks for it; tomorrow stands in behind it. */
  const asking = !draft.date;
  const date = draft.date || tomorrowIn(zone, new Date());
  const first = asking ? (
    <Dialog label={tCreate("startTitle")} onDismiss={() => {}}>
      <div className="pb-(--box-pad)">
        <WhenStep date="" language={language} onContinue={begin} />
      </div>
    </Dialog>
  ) : null;
  /* Drawn again once the card is answered, in the language picked there. */
  const key = asking ? "asking" : "ready";
  const questions = draft.questions ?? DEFAULT_QUESTIONS;
  /* This type's own work: the draft's card, or the one kept while the host tried the other type. */
  const own = ownCard(draft, props.kind);
  /* The template that work was made on, when it isn't this one. */
  const from = own && own.templateId !== templateId ? own.templateId : null;
  /* The Design tab's Type and templates: picking one of the other type (or another simple one) opens its editor. */
  const choice = {
    templates: props.templates,
    pictures: props.pictures,
    onLeave: switchTo,
  };

  if (props.kind === "simple") {
    const { template } = props;
    return (
      <>
        <HostInvitationEditor
          key={key}
          template={template}
          /* The date is the draft's, as a guest page's is the event's. */
          initial={invitationValues(
            template,
            { date, language },
            simpleCard(
              own,
              template,
              from ? props.samples[from]?.[own?.language ?? language] : null,
              language,
            ),
          )}
          initialEnvelope={(own?.card ?? card)?.envelope}
          initialOpening={
            own?.card.kind === "simple" ? own.card.opening : undefined
          }
          language={language}
          guestCatalogs={props.guestCatalogs}
          questions={questions}
          draft={editing}
          backTo={galleryFor(draft)}
          backLabel={tCreate("back")}
          moreTemplates={galleryFor(draft)}
          typeChoice={choice}
        />
        {first}
      </>
    );
  }

  const { library } = props;
  const template = library.templates.find(({ id }) => id === templateId);
  let initial: ModularState | null = null;
  if (own?.card.kind === "modular") {
    const { palette, fontPair, pattern, corners, envelope, sections, values } =
      own.card;
    initial = {
      palette,
      fontPair,
      pattern,
      corners,
      envelope,
      sections,
      values,
    };
    const before = library.templates.find(({ id }) => id === own.templateId);
    if (before) {
      const was = own.language ?? language;
      initial = switchModularLanguage(initial, before, library, was, language);
    }
    if (from && template) {
      initial = applyTemplate(initial, before, template, library, language);
    }
  } else if (template) {
    initial = initialState(template, library, language);
    /* A simple invitation's words don't fit a modular one; its envelope switch does. */
    if (card) initial = { ...initial, envelope: card.envelope };
  }
  if (!initial) return <EditorSkeleton />;

  return (
    <>
      <ModularEditor
        key={key}
        library={library}
        initial={initial}
        templateId={templateId}
        basics={{ date }}
        language={language}
        guestCatalogs={props.guestCatalogs}
        questions={questions}
        draft={editing}
        backTo={galleryFor(draft)}
        backLabel={tCreate("back")}
        moreTemplates={galleryFor(draft)}
        /* Switched on screen: the draft's next write takes it, the address follows for a reload. */
        onTemplate={moveTo}
        typeChoice={choice}
      />
      {first}
    </>
  );
}

/**
 * A simple card as the editor starts from it. Made on another simple template
 * (`samples` are that template's), only the words its host changed go on;
 * matching fields carry them, the rest are this template's samples.
 * Made on this one, its untouched samples follow the draft's `language`.
 */
function simpleCard(
  own: KeptCard | null,
  template: InvitationTemplate,
  samples: Record<string, string> | null | undefined,
  language: Language,
): InvitationDoc | null {
  if (own?.card.kind !== "simple") return null;
  const { card } = own;
  const values = samples
    ? ownValues(card.values, samples)
    : switchCardLanguage(
        template.fields,
        card.values,
        own.language ?? language,
        language,
      );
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

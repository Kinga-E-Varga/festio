"use client";

import { useLocale } from "next-intl";
import { ContentCard } from "@/components/editor/ContentCard";
import type { StoredQuestion } from "@/db/schemas/event";
import { localized, type Language } from "@/lib/language";
import type {
  InvitationBasics,
  ModularLibrary,
  ModularState,
} from "@/types/modular";
import { PaletteColors } from "./palette";
import { hasContent } from "@/modular/content";
import { RSVP_ID } from "@/modular/nav";
import { sectionsOn } from "@/modular/state";
import { RepliesTab } from "../replies/RepliesTab";
import { SectionFields } from "./SectionFields";

/** A section's card in the Content tab, for the preview's Content button to scroll to. */
export function contentCardId(section: string) {
  return `content-card-${section}`;
}

interface ContentTabProps {
  library: ModularLibrary;
  state: ModularState;
  basics: InvitationBasics;
  /** The invitation's language: what a date format is previewed in. */
  language: Language;
  /** The one section whose fields are out; null for none. */
  openSection: string | null;
  onOpen: (id: string | null) => void;
  /** Save was tried with an empty required field: show every such error. */
  showErrors: boolean;
  onChange: (next: ModularState) => void;
  /** The reply questions, archived ones too: in the RSVP card. */
  questions: StoredQuestion[];
  onQuestions: (questions: StoredQuestion[]) => void;
}

/**
 * Every section that is on and has something to edit, in page order,
 * numbered as the page shows them:
 * Design's card with the number laid out like the Design boxes' icons
 * (01, 02…, the same gap to the name). A card opens its section's
 * fields under it; opening one closes the one that was open. The RSVP
 * card holds the reply form's questions too.
 */
export function ContentTab({
  library,
  state,
  basics,
  language,
  openSection,
  onOpen,
  showErrors,
  onChange,
  questions,
  onQuestions,
}: ContentTabProps) {
  const host = useLocale() as Language;
  const shown = sectionsOn(state, library);
  const palette = library.palettes.find(({ id }) => id === state.palette);

  return (
    <PaletteColors value={palette?.colors ?? null}>
      <div className="mb-8 flex flex-col">
        <div className="flex flex-col gap-5">
          {shown.map(({ definition, variant }, index) => {
            /* Numbered by its place on the page, even past one left out. */
            if (!hasContent(definition) && definition.id !== RSVP_ID) {
              return null;
            }
            const open = openSection === definition.id;
            return (
              <ContentCard
                key={definition.id}
                id={contentCardId(definition.id)}
                panelId={`content-fields-${definition.id}`}
                number={index + 1}
                name={localized(definition.name, host)}
                open={open}
                onToggle={() => onOpen(open ? null : definition.id)}
              >
                <SectionFields
                  library={library}
                  definition={definition}
                  variant={variant}
                  state={state}
                  basics={basics}
                  language={language}
                  showErrors={showErrors}
                  onChange={onChange}
                />
                {/* The reply form's questions live in its section's card. */}
                {definition.id === RSVP_ID ? (
                  <RepliesTab
                    questions={questions}
                    onChange={onQuestions}
                    language={language}
                  />
                ) : null}
              </ContentCard>
            );
          })}
        </div>
      </div>
    </PaletteColors>
  );
}

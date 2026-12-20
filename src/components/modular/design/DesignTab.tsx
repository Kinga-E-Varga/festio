"use client";

import type { ReactNode } from "react";
import type { Language } from "@/lib/language";
import { DEFAULT_CORNERS, isCornersId } from "@/modular/corners";
import type { ModularLibrary, ModularState } from "@/types/modular";
import {
  CornersPicker,
  FontPairPicker,
  PalettePicker,
  PatternPicker,
} from "./LookPickers";
import { EnvelopeCard } from "@/components/editor/EnvelopeCard";
import { SectionsList } from "./SectionsList";
import { TemplatePicker } from "./TemplatePicker";

interface DesignTabProps {
  library: ModularLibrary;
  state: ModularState;
  /** The template shown as current. Never stored. */
  templateId: string;
  /** The invitation's language. */
  language: Language;
  /** `show`: a section to bring into view once the change is drawn. */
  onChange: (next: ModularState, show?: string) => void;
  onTemplate: (id: string) => void;
  /** On an event being made: the gallery, for every template. */
  moreTemplates?: string;
  /** The tab's top: the Type. On a draft it lists the templates itself, so the picker below is left out. */
  top?: { node: ReactNode; templates: boolean };
  /** The Design tab's one section with its styles out. */
  openStyles: string | null;
  onOpenStyles: (id: string | null) => void;
  /** One of a section's styles picked. */
  onStylePicked: () => void;
}

/**
 * The Design tab, top to bottom: type (on a draft or a made event),
 * template, palette, pattern, fonts,
 * corners, envelope and sections.
 */
export function DesignTab({
  library,
  state,
  templateId,
  language,
  onChange,
  onTemplate,
  moreTemplates,
  top,
  openStyles,
  onOpenStyles,
  onStylePicked,
}: DesignTabProps) {
  return (
    <div className="flex flex-col">
      {top?.node}
      {top?.templates ? null : (
        <TemplatePicker
          library={library}
          language={language}
          current={templateId}
          onPick={onTemplate}
          moreTemplates={moreTemplates}
        />
      )}
      <PalettePicker
        palettes={library.palettes}
        current={state.palette}
        onPick={(id) => onChange({ ...state, palette: id })}
      />
      <PatternPicker
        patterns={library.patterns}
        current={state.pattern}
        onPick={(id) => onChange({ ...state, pattern: id })}
      />
      <FontPairPicker
        fontPairs={library.fontPairs}
        current={state.fontPair}
        onPick={(id) => onChange({ ...state, fontPair: id })}
      />
      <CornersPicker
        current={isCornersId(state.corners) ? state.corners : DEFAULT_CORNERS}
        onPick={(id) => onChange({ ...state, corners: id })}
      />
      <EnvelopeCard
        on={state.envelope}
        onChange={(on) => onChange({ ...state, envelope: on })}
      />
      <SectionsList
        library={library}
        templateId={templateId}
        state={state}
        language={language}
        onChange={onChange}
        openStyles={openStyles}
        onOpenStyles={onOpenStyles}
        onStylePicked={onStylePicked}
      />
    </div>
  );
}

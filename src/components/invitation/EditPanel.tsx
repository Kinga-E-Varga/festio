"use client";

import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import type {
  FieldScope,
  InvitationTemplate,
  TemplateField,
  TemplateValues,
} from "@/types/invitation";
import type { StoredQuestion } from "@/db/schemas/event";
import { DEFAULT_DATE_FORMAT, EVENT_DATE } from "@/lib/invitation";
import { localized, type Language } from "@/lib/language";
import { RepliesTab } from "@/components/modular/replies/RepliesTab";
import { longDate } from "@/modular/content";
import { ContentCard } from "@/components/editor/ContentCard";
import { DateFormatSelect } from "./DateFormatSelect";
import { DraftDateInput, useDraftDate } from "./DraftDate";
import { TAB_LABEL, type PanelTabId } from "./PanelTabs";
import { INPUT } from "@/components/dashboard/styles";
import type { CardOpening } from "@/components/envelope/card";
import { EnvelopeCard } from "@/components/editor/EnvelopeCard";
import { MoreTemplates } from "@/components/editor/MoreTemplates";
import { EditorHeading } from "@/components/dashboard/event-editor/EditorSection";
import { LanguageTab } from "./LanguageTab";
import { SidePanel } from "./SidePanel";

interface EditPanelProps {
  template: InvitationTemplate;
  values: TemplateValues;
  /** The invitation's language — the date options are previewed in it. */
  language: Language;
  /** The Language tab's pick. */
  onLanguage: (language: Language) => void;
  /** Always mounted; this slides it in over the RSVP panel instead of replacing it. */
  open: boolean;
  /** The open tab, picked on the editor's strip. */
  tab: PanelTabId;
  onChange: (id: string, value: string) => void;
  onClose: () => void;
  /** The Design tab's switch: guests open an envelope first. */
  envelope: boolean;
  onEnvelope: (on: boolean) => void;
  /** How the card comes out of the envelope, to compare the two. */
  opening: CardOpening;
  onOpening: (opening: CardOpening) => void;
  /** The reply form's questions as the editor holds them, and where its changes go. */
  questions: StoredQuestion[];
  onQuestions: (questions: StoredQuestion[]) => void;
  /** On an event being made: the gallery, for every template. */
  moreTemplates?: string;
  /** The Design tab's top: the Type (and on a draft its templates), in place of the template's name. */
  top?: ReactNode;
}

/**
 * The host's editor, its fields generated from `template.fields` alone — a
 * different template yields a different form with no change here.
 *
 * Its own copy and the field labels are host chrome, so they read the host's
 * locale; only the previewed dates are in the invitation's `language`.
 *
 * Always mounted and stacked on top of the RSVP panel, which it slides over
 * on a transform rather than replacing, so neither panel ever has to react
 * to the other's presence. `.edit` in `globals.css` decides where it lies at
 * each width; one tree, not one per breakpoint, or every `field-*` id would
 * exist twice and the labels would point at the copy that isn't on screen.
 */
export function EditPanel({
  template,
  values,
  language,
  onLanguage,
  open,
  tab,
  onChange,
  onClose,
  envelope,
  onEnvelope,
  opening,
  onOpening,
  questions,
  onQuestions,
  moreTemplates,
  top,
}: EditPanelProps) {
  const tHost = useTranslations("HostEditor");
  /* Content's one open card: none to start with, as a modular invitation's. */
  const [openCard, setOpenCard] = useState<FieldScope | null>(null);
  const fieldsOf = (scope: FieldScope) =>
    template.fields.filter((field) => (field.scope ?? "card") === scope);

  return (
    <SidePanel
      panelClassName="edit"
      open={open}
      inert={!open}
      title={tHost(TAB_LABEL[tab])}
      onClose={onClose}
    >
      {/*
       * `w-full` is what makes it fill: the auto margins that centre it also
       * turn off the column's stretch, so without it the form would only be as
       * wide as its widest label.
       */}
      <div className="flex flex-col w-full max-w-[640px] mx-auto">
        {tab === "content" ? (
          <div className="mb-8 flex flex-col gap-5">
            <ContentCard
              panelId="content-fields-card"
              number={1}
              name={tHost("cardInvitation")}
              open={openCard === "card"}
              onToggle={() => setOpenCard(openCard === "card" ? null : "card")}
            >
              {fieldsOf("card").map((field) => (
                <Field
                  key={field.id}
                  field={field}
                  value={values[field.id] ?? ""}
                  eventDate={values[EVENT_DATE] ?? ""}
                  language={language}
                  onChange={onChange}
                />
              ))}
            </ContentCard>
            <ContentCard
              panelId="content-fields-rsvp"
              number={2}
              name={tHost("cardReplies")}
              open={openCard === "rsvp"}
              onToggle={() => setOpenCard(openCard === "rsvp" ? null : "rsvp")}
            >
              {fieldsOf("rsvp").map((field) => (
                <Field
                  key={field.id}
                  field={field}
                  value={values[field.id] ?? ""}
                  eventDate={values[EVENT_DATE] ?? ""}
                  language={language}
                  onChange={onChange}
                />
              ))}
              <RepliesTab
                questions={questions}
                onChange={onQuestions}
                language={language}
              />
            </ContentCard>
          </div>
        ) : tab === "language" ? (
          <LanguageTab value={language} onChange={onLanguage} />
        ) : (
          <>
            {top ??
              (moreTemplates ? (
                <TemplateGroup name={template.name} href={moreTemplates} />
              ) : null)}
            <EnvelopeCard
              on={envelope}
              onChange={onEnvelope}
              opening={{ value: opening, onPick: onOpening }}
            />
          </>
        )}
      </div>
    </SidePanel>
  );
}

/** The Design tab's template, on an event being made: its name, and the gallery for another. */
function TemplateGroup({ name, href }: { name: string; href: string }) {
  const t = useTranslations("DesignTab");
  return (
    <div
      role="group"
      aria-labelledby="design-heading-template"
      className="mb-8 flex flex-col gap-2"
    >
      <EditorHeading id="design-heading-template" title={t("template")} />
      <p className="row-face">{name}</p>
      <MoreTemplates href={href} />
    </div>
  );
}

/** One slot from `template.fields`, with the control its type asks for. */
function Field({
  field,
  value,
  eventDate,
  language,
  onChange,
}: {
  field: TemplateField;
  value: string;
  /** The event's own date — what a `dateFormat` choice is previewed against. */
  eventDate: string;
  /** The language the previewed dates are written in. */
  language: Language;
  onChange: (id: string, value: string) => void;
}) {
  const t = useTranslations("HostEditor");
  const hostLocale = useLocale();
  const id = `field-${field.id}`;
  const label = localized(field.label, hostLocale);

  if (field.type === "dateFormat") {
    return (
      <DateFields
        id={id}
        label={label}
        value={value || DEFAULT_DATE_FORMAT}
        eventDate={eventDate}
        language={language}
        onChange={(next) => onChange(field.id, next)}
      />
    );
  }

  return (
    // Festio's own form, the event editor's fields — never the invitation's palette.
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label-caps">
        {label}
      </label>
      {field.type === "longText" ? (
        <textarea
          id={id}
          rows={3}
          value={value}
          maxLength={field.maxLength}
          onChange={(control) => onChange(field.id, control.target.value)}
          className={`${INPUT} resize-none`}
        />
      ) : (
        <input
          id={id}
          type={INPUT_TYPE[field.type]}
          value={value}
          maxLength={field.maxLength}
          onChange={(control) => onChange(field.id, control.target.value)}
          className={INPUT}
        />
      )}
      {/*
       * The reply panel shows this line only above the breakpoint — on a
       * phone the guest sees just the Respond bar — so the host is told.
       */}
      {field.id === "rsvpMessage" ? (
        <p className="hint-text">{t("rsvpMessageHint")}</p>
      ) : null}
    </div>
  );
}

/**
 * A simple invitation's date, laid out as a modular one's Date & time: the date itself (the
 * event's: a field only while it is being made, else a line pointing to
 * Event settings), then how it is written, every option the real date.
 */
function DateFields({
  id,
  label,
  value,
  eventDate,
  language,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  eventDate: string;
  language: Language;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("HostEditor");
  const host = useLocale() as Language;
  /* An event still being made: its date changes here. */
  const onDate = useDraftDate();

  return (
    <>
      <div className="flex flex-col gap-1.5">
        {onDate ? (
          <>
            <label htmlFor="field-event-date" className="label-caps">
              {label}
            </label>
            <DraftDateInput
              id="field-event-date"
              date={eventDate}
              onDate={onDate}
            />
          </>
        ) : (
          <>
            <span className="label-caps">{label}</span>
            <p className="field-text">{longDate(eventDate, host)}</p>
            <p className="hint-text">{t("dateHint")}</p>
          </>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="label-caps">
          {t("dateFormat")}
        </label>
        <DateFormatSelect
          id={id}
          value={value}
          eventDate={eventDate}
          language={language}
          onChange={onChange}
        />
      </div>
    </>
  );
}

const INPUT_TYPE: Record<string, string> = {
  text: "text",
  date: "date",
  time: "time",
};

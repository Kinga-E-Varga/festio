"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Choice } from "@/components/dashboard/event-editor/Choice";
import { ALERT } from "@/components/dashboard/styles";
import { ContentCard } from "@/components/editor/ContentCard";
import { SidePanel } from "@/components/invitation/SidePanel";
import { CONCERTINA_TITLE_MAX, CONCERTINA_TEXT_MAX } from "@/db/limits";
import {
  cardTitles,
  lastChoices,
  pageProblem,
  type PaperChoice,
  type PaperContent,
  type PaperFits,
  type PaperPageId,
  type PaperPageNumber,
  type Place,
  type PlaceTime,
  secondChoices,
  thirdChoices,
} from "@/lib/concertina";
import type { ConcertinaSettings } from "@/types/print";
import { ContactFields } from "./ContactFields";
import { Instructions } from "./Instructions";
import { LineField } from "./LineField";
import { NoteFields } from "./NoteFields";
import { PaperColour } from "./PaperColour";
import { PrintFields } from "./PrintFields";
import { ScheduleFields } from "./ScheduleFields";
import { VenueFields } from "./VenueFields";

interface ConcertinaPanelProps {
  settings: ConcertinaSettings;
  content: PaperContent;
  fits: PaperFits;
  /** Whether the form is showing. Answered at every width. */
  open: boolean;
  /** A past or kept event: nothing can be changed (`PrintFields`). */
  locked: boolean;
  onChange: <Key extends keyof ConcertinaSettings>(
    key: Key,
    value: ConcertinaSettings[Key],
  ) => void;
  /** What happens at a location, reworded for the card. */
  onPlaceLabel: (place: Place, label: string) => void;
  /** A location's start time, by its place on the card. */
  onTime: (place: Place, change: Partial<PlaceTime>) => void;
  eventDate: string;
  /** One of the schedule's events, on the card or left out. */
  onEvent: (id: string, on: boolean) => void;
  /** One of the contacts, on the card or left out. */
  onPerson: (id: string, on: boolean) => void;
  /** The one page whose settings are out, as in the Content tab. */
  openPage: PaperPageNumber | null;
  onOpenPage: (page: PaperPageNumber | null) => void;
  /** Export was tried with a start time missing. */
  marked: boolean;
  onClose: () => void;
}

/**
 * A Signature printable's settings: what each page after the cover holds,
 * the card's own text while a page has it, and the paper's colour. A choice that
 * can't be made says why.
 */
export function ConcertinaPanel({
  settings,
  content,
  fits,
  open,
  locked,
  openPage,
  onOpenPage,
  marked,
  eventDate,
  onChange,
  onPlaceLabel,
  onTime,
  onEvent,
  onPerson,
  onClose,
}: ConcertinaPanelProps) {
  const t = useTranslations("ConcertinaPanel");
  const tHost = useTranslations("HostEditor");
  const { second, third, last, text } = settings;
  /* Under the page that holds the location. */
  const places = (
    <VenueFields
      settings={settings}
      content={content}
      marked={marked}
      eventDate={eventDate}
      onLabel={onPlaceLabel}
      onTime={onTime}
    />
  );

  /* What is typed, and the invitation's own behind it. */
  const titles = cardTitles(settings, content);
  const headings = cardTitles({}, content);
  const titleField = (key: keyof typeof titles) => (
    <LineField
      id={`concertina-${key}`}
      label={t(key)}
      placeholder={headings[key]}
      value={titles[key]}
      maxLength={CONCERTINA_TITLE_MAX}
      rows={2}
      onChange={(value) => onChange(key, value)}
    />
  );
  const locationTitle = titleField("locationTitle");

  const card = { settings, content, fits, openPage, onOpenPage };

  return (
    <SidePanel
      panelClassName="sheet-form"
      open={open}
      title={tHost("printSettings")}
      onClose={onClose}
    >
      <div className="mx-auto flex w-full max-w-[640px] flex-col">
        <PrintFields locked={locked}>
          <PaperColour
            tinted={settings.tinted}
            onChange={(on) => onChange("tinted", on)}
            className="mb-8"
          />

          <div className="mb-6 flex flex-col gap-5">
            <PageCard
              {...card}
              page={2}
              choices={secondChoices(content, fits)}
              value={second}
              onPick={(id) => onChange("second", id)}
            >
              {second !== "location" ? (
                <LineField
                  id="concertina-text"
                  label={t("textLabel")}
                  placeholder={t("textPlaceholder")}
                  value={text}
                  maxLength={CONCERTINA_TEXT_MAX}
                  rows={5}
                  onChange={(value) => onChange("text", value)}
                />
              ) : null}
              {second === "location" ? locationTitle : null}
              {second !== "text" ? places : null}
            </PageCard>
            <PageCard
              {...card}
              page={3}
              choices={thirdChoices(content, second)}
              value={third}
              onPick={(id) => onChange("third", id)}
            >
              {third === "schedule" && content.schedule ? (
                <>
                  {titleField("scheduleTitle")}
                  <ScheduleFields
                    settings={settings}
                    schedule={content.schedule}
                    onEvent={onEvent}
                  />
                </>
              ) : null}
              {third === "notes" ? (
                <NoteFields
                  settings={settings}
                  content={content}
                  onTexts={(notes) => onChange("noteTexts", notes)}
                  onColors={(on) => onChange("noteColors", on)}
                />
              ) : null}
              {second === "text" ? locationTitle : null}
              {second === "text" ? places : null}
            </PageCard>
            <PageCard
              {...card}
              page={4}
              choices={lastChoices(content)}
              value={last}
              onPick={(id) => onChange("last", id)}
            >
              {last === "replyContact" && content.contact ? (
                <>
                  {titleField("contactTitle")}
                  <ContactFields
                    settings={settings}
                    people={content.contact.people}
                    onPerson={onPerson}
                  />
                </>
              ) : null}
              {titleField("replyTitle")}
            </PageCard>
          </div>
        </PrintFields>

        <Instructions>
          <ul className="space-y-2 text-justify text-[12.5px] leading-[1.5]">
            {(t.raw("steps") as string[]).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Instructions>
      </div>
    </SidePanel>
  );
}

/**
 * One page's card, as a section's in the Content tab: its number and what it
 * holds, the choice and that choice's settings rolling out under it. What is
 * wrong with the page shows whether the card is open or not.
 */
function PageCard<T extends PaperPageId>({
  page,
  choices,
  value,
  settings,
  content,
  fits,
  openPage,
  onOpenPage,
  onPick,
  children,
}: {
  page: PaperPageNumber;
  choices: PaperChoice<T>[];
  value: T;
  settings: ConcertinaSettings;
  content: PaperContent;
  fits: PaperFits;
  openPage: PaperPageNumber | null;
  onOpenPage: (page: PaperPageNumber | null) => void;
  onPick: (value: T) => void;
  children: ReactNode;
}) {
  const t = useTranslations("ConcertinaPanel");
  const open = openPage === page;
  const labelId = `concertina-shows-${page}`;
  const problem = pageProblem(value, settings, content, fits);
  const alert = problem ? <p className={ALERT}>{t(problem)}</p> : null;
  return (
    <div className="flex flex-col gap-2">
      <ContentCard
        panelId={`concertina-page-${page}`}
        number={page}
        name={t(`pages.${value as PaperPageId}`)}
        open={open}
        onToggle={() => onOpenPage(open ? null : page)}
      >
        {alert}
        {choices.length > 1 ? (
          <div className="flex flex-col gap-1">
            <p id={labelId} className="editor-heading">
              {t("shows")}
            </p>
            <div
              role="radiogroup"
              aria-labelledby={labelId}
              className="flex flex-col row-face"
            >
              {choices.map((choice) => {
                /* The current one is never shut out: what is wrong with it is said above. */
                const blocked = choice.value !== value ? choice.blocked : null;
                return (
                  <Choice
                    key={choice.value}
                    name={`concertina-choice-${page}`}
                    checked={choice.value === value}
                    onPick={() => onPick(choice.value)}
                    disabled={Boolean(blocked)}
                    note={blocked ? t(`blocked.${blocked}`) : undefined}
                  >
                    {t(`pages.${choice.value as PaperPageId}`)}
                  </Choice>
                );
              })}
            </div>
          </div>
        ) : null}
        {children}
      </ContentCard>
      {open ? null : alert}
    </div>
  );
}

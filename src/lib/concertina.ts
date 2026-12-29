import type { Language } from "@/lib/language";
import { swatchHex } from "@/modular/cards/DressCodeCard";
import {
  formatTime,
  groups,
  isOn,
  list,
  shortDay,
  text,
} from "@/modular/content";
import { noteItems, type NoteKind } from "@/modular/notes";
import { NOTES_ID, sectionsOn, variantInfo } from "@/modular/state";
import type { ConcertinaSettings } from "@/types/print";
import type {
  ColorRole,
  ListItem,
  ModularLibrary,
  ModularState,
  SectionValues,
} from "@/types/modular";

/*
 * The concertina card, a Signature invitation's printable: four pages on one
 * strip. Page 1 is the cover, the host picks what 2 to 4 hold. Here is what
 * of the invitation can go on paper, and which picks make a card that works:
 * the location always on it, never twice.
 */

/** A page's layout, after the cover: what the host picks. */
export type PaperPageId =
  | ConcertinaSettings["second"]
  | ConcertinaSettings["third"]
  | ConcertinaSettings["last"];

/** A page the host sets up: every one after the cover. */
export type PaperPageNumber = 2 | 3 | 4;

/**
 * How much each page's lettering shrinks to fit (1 for none), null when it
 * doesn't fit even at its smallest. A page not measured yet counts as fitting.
 */
export type PaperFits = Partial<Record<PaperPageId, number | null>>;

export interface PaperDay {
  /** The date alone ("17 Sept"), as over the locations; empty when the host set none. */
  date: string;
  /** `id` is its own words, as it has none: reworded, it is another event. */
  items: { id: string; time: string; title: string }[];
}

/** One of the helpful notes: dress code, gifts or the host's own. */
export interface PaperNote {
  title: string;
  body: string;
  /** Switched off: kept, not printed. */
  off?: boolean;
}

export interface PaperSwatches {
  label: string;
  colors: string[];
}

/** Someone guests can ask. */
export interface PaperPerson {
  /** Its own words, as it has none: changed online, it is another contact. */
  id: string;
  role: string;
  name: string;
  /** The phone, or the email without one. */
  reach: string;
}

/** The invitation's words as the paper prints them; empty or null for what it doesn't show, Festio's own once `withGeneric` has filled in. */
export interface PaperContent {
  /** The text box's larger words: what the card's own text starts as. */
  text: string;
  location: {
    heading: string;
    places: { label: string; venue: string; address: string }[];
  };
  schedule: { heading: string; days: PaperDay[] } | null;
  /** Dress code and gifts, as the invitation has them; without either, the host's first own note. */
  notes: PaperNote[];
  /** The host's first own note that isn't in `notes`: what an added one starts as. */
  nextNote: PaperNote | null;
  /** The dress code's colours, printed when the host wants them. */
  swatches: PaperSwatches | null;
  reply: { heading: string };
  contact: {
    heading: string;
    people: PaperPerson[];
  } | null;
}

/** A section's words, only the fields the host sees online: a style may leave out some that still hold a sample. */
interface Shown {
  values: SectionValues;
  text: (id: string) => string;
  /** A list item's field, `path` its list (`venues`, `days.items`). */
  item: (path: string, item: ListItem, id: string) => string;
}

function shownBy(values: SectionValues, shows: readonly string[]): Shown {
  const paths = new Set(shows.map((path) => path.replace(/\.first$/, "")));
  return {
    values,
    text: (id) => (paths.has(id) ? text(values, id).trim() : ""),
    item: (path, item, id) =>
      paths.has(`${path}.${id}`) ? (item[id] ?? "").trim() : "",
  };
}

/** A heading's two lines as one: they are one sentence as often as two. */
function headingOf(section: Shown): string {
  return [section.text("heading"), section.text("headingItalic")]
    .filter(Boolean)
    .join(" ");
}

/** What of the invitation can be printed, in its own language. */
export function paperContent(
  state: ModularState,
  library: ModularLibrary,
  language: Language,
): PaperContent {
  const on = new Map(
    sectionsOn(state, library).map((each) => [each.definition.id, each]),
  );
  const section = (id: string): Shown | null => {
    const found = on.get(id);
    return found
      ? shownBy(
          state.values[id] ?? {},
          variantInfo(found.definition, found.variant).shows,
        )
      : null;
  };
  /* Dress code or Gifts: the section itself, else its card in Helpful notes. */
  const note = (id: Exclude<NoteKind, "custom">): Shown | null => {
    const own = section(id);
    if (own) return own;
    const notes = state.values[NOTES_ID] ?? {};
    const drawn =
      on.has(NOTES_ID) &&
      noteItems(list(notes, "items"), notes).some(({ kind }) => kind === id);
    const card = library.sections.find((each) => each.id === id)?.noteCard;
    return drawn && card ? shownBy(state.values[id] ?? {}, card) : null;
  };
  const colors = library.palettes.find(
    ({ id }) => id === state.palette,
  )?.colors;

  const dress = note("dress-code");
  const swatches = swatchesOf(dress, colors);
  /* A dress code of colours alone still has a note for them to go under. */
  const dressNote =
    noteOf(dress) ??
    (dress && swatches ? { title: headerOf(dress), body: "" } : null);
  const started = [dressNote, noteOf(note("gifts"))].filter((each) => !!each);
  const own = ownNotes(section(NOTES_ID));
  const reply = section("rsvp");
  return {
    text: section("textbox")?.text("largeText") ?? "",
    location: locationOf(section("location")),
    schedule: scheduleOf(section("schedule"), language),
    notes: started.length > 0 ? started : own.slice(0, 1),
    nextNote: own[started.length > 0 ? 0 : 1] ?? null,
    swatches,
    reply: {
      heading: reply ? headingOf(reply) : "",
    },
    contact: contactOf(section("contact")),
  };
}

/** Festio's own words, in the invitation's language, where it has no text or no location title. */
export function withGeneric(
  content: PaperContent,
  generic: { text: string; locationTitle: string },
): PaperContent {
  const { text, location } = content;
  return {
    ...content,
    text: text || generic.text,
    location: {
      ...location,
      heading: location.heading || generic.locationTitle,
    },
  };
}

function locationOf(section: Shown | null): PaperContent["location"] {
  if (!section) return { heading: "", places: [] };
  const places = list(section.values, "venues")
    .map((venue) => ({
      label: section.item("venues", venue, "label"),
      venue: section.item("venues", venue, "venue"),
      address: section.item("venues", venue, "address"),
    }))
    .filter(({ venue, address }) => venue || address);
  return { heading: headingOf(section), places };
}

function scheduleOf(
  section: Shown | null,
  language: Language,
): PaperContent["schedule"] {
  if (!section) return null;
  const days = groups(section.values, "days")
    .map(({ values, items }) => {
      const iso = section.item("days", values, "date");
      return {
        date: iso ? shortDay(iso, language) : "",
        items: items
          .map((item) => {
            const time = section.item("days.items", item, "time");
            const title = section.item("days.items", item, "title");
            return {
              id: [iso, time, title].join("\n"),
              time: formatTime(time, language),
              title,
            };
          })
          .filter(({ time, title }) => time || title),
      };
    })
    .filter(({ items }) => items.length > 0);
  return days.length > 0 ? { heading: headingOf(section), days } : null;
}

/** What a note without a title of its own is called: its section's heading or small line. */
function headerOf(section: Shown): string {
  return headingOf(section) || section.text("eyebrow");
}

/**
 * Dress code's or gifts' words, the section's own heading or small line when
 * there is no title; null when it says nothing. Words alone: a bank account
 * doesn't belong on a card, a registry link can't be opened there.
 */
function noteOf(section: Shown | null): PaperNote | null {
  if (!section) return null;
  const title = section.text("title");
  const body = [section.text("body"), section.text("note")]
    .filter(Boolean)
    .join("\n");
  return title || body
    ? {
        title: title || headerOf(section),
        body,
      }
    : null;
}

/** The notes the host wrote themselves in Helpful notes. */
function ownNotes(section: Shown | null): PaperNote[] {
  if (!section) return [];
  return noteItems(list(section.values, "items"), section.values)
    .filter(({ kind }) => kind === "custom")
    .map((item) => ({
      title: section.item("items", item, "title"),
      body: section.item("items", item, "text"),
    }))
    .filter(({ title, body }) => title || body);
}

function swatchesOf(
  section: Shown | null,
  palette: Record<ColorRole, string> | undefined,
): PaperSwatches | null {
  if (!section || !palette || !isOn(section.values, "showSwatches")) {
    return null;
  }
  const colors = list(section.values, "swatches")
    .map(({ color }) => swatchHex(color ?? "", palette))
    .filter(Boolean);
  return colors.length > 0
    ? { label: section.text("swatchLabel"), colors }
    : null;
}

function contactOf(section: Shown | null): PaperContent["contact"] {
  if (!section) return null;
  const people = list(section.values, "people")
    .map((person) => {
      const role = section.item("people", person, "role");
      const name = section.item("people", person, "name");
      const reach =
        section.item("people", person, "phone") ||
        section.item("people", person, "email");
      return { id: [role, name, reach].join("\n"), role, name, reach };
    })
    .filter(({ reach }) => reach);
  return people.length > 0 ? { heading: headingOf(section), people } : null;
}

/** A location as printed. */
export type Place = PaperContent["location"]["places"][number];

/** What a location's start time and small line are kept under: its words online, as it has no id, numbered when another says the same. Reworded there, its time is asked again and its line is the online one. */
function placeKey({ location: { places } }: PaperContent, place: Place) {
  const words = ({ label, venue, address }: Place) =>
    `${label}\n${venue || address}`;
  const key = words(place);
  const same = places
    .slice(0, places.indexOf(place))
    .filter((each) => words(each) === key).length;
  return same > 0 ? `${key}\n${same + 1}` : key;
}

/** When a location starts: the time (`HH:MM`) and, when it isn't the event's day, the date; empty for none. */
export interface PlaceTime {
  time: string;
  date: string;
}

/** A location's start as the host set it. */
export function timeOf(
  { times }: Pick<ConcertinaSettings, "times">,
  content: PaperContent,
  place: Place,
): PlaceTime {
  const key = placeKey(content, place);
  const found = times.find((each) => each.place === key);
  return { time: found?.time ?? "", date: found?.date ?? "" };
}

/** The settings with one location's time or date changed; those of locations no longer there go. */
export function withTime(
  settings: ConcertinaSettings,
  content: PaperContent,
  place: Place,
  change: Partial<PlaceTime>,
): ConcertinaSettings {
  const kept = new Map(
    content.location.places.map((each) => [
      placeKey(content, each),
      timeOf(settings, content, each),
    ]),
  );
  kept.set(placeKey(content, place), {
    ...timeOf(settings, content, place),
    ...change,
  });
  return {
    ...settings,
    times: [...kept]
      .filter(([, { time, date }]) => time || date)
      .map(([key, { time, date }]) => ({
        place: key,
        time,
        ...(date && { date }),
      })),
  };
}

/** What the card says happens at a location: the host's words once edited, until then the invitation's. */
export function placeLabel(
  { placeLabels = [] }: Pick<ConcertinaSettings, "placeLabels">,
  content: PaperContent,
  place: Place,
): string {
  const key = placeKey(content, place);
  return placeLabels.find((each) => each.place === key)?.label ?? place.label;
}

/** The settings with what happens at one location reworded; the words of locations no longer there go. */
export function withPlaceLabel(
  settings: ConcertinaSettings,
  content: PaperContent,
  place: Place,
  label: string,
): ConcertinaSettings {
  const key = placeKey(content, place);
  const there = content.location.places.map((each) => placeKey(content, each));
  const others = (settings.placeLabels ?? []).filter(
    (each) => each.place !== key && there.includes(each.place),
  );
  return { ...settings, placeLabels: [...others, { place: key, label }] };
}

/** The locations as printed. */
export function printedPlaces(
  settings: Pick<ConcertinaSettings, "placeLabels">,
  content: PaperContent,
): Place[] {
  return content.location.places.map((place) => ({
    ...place,
    label: placeLabel(settings, content, place).trim(),
  }));
}

/** Without the schedule on it, the card says when each location starts. */
export function asksTimes({ third }: Pick<ConcertinaSettings, "third">) {
  return third !== "schedule";
}

/** The locations still without the start time the card needs. */
export function missingTimes(
  settings: ConcertinaSettings,
  content: PaperContent,
): Place[] {
  return asksTimes(settings)
    ? content.location.places.filter(
        (place) => !timeOf(settings, content, place).time,
      )
    : [];
}

/** The starts as printed, in the locations' order; none with the schedule on the card. One on another day than the event's, and each prints its date. */
export function placeTimes(
  settings: ConcertinaSettings,
  content: PaperContent,
  language: Language,
  eventDate: string,
): PlaceTime[] {
  if (!asksTimes(settings)) return [];
  const starts = content.location.places.map((place) => {
    const { time, date } = timeOf(settings, content, place);
    return { time, date: date || eventDate };
  });
  const dated = starts.some(({ date }) => date !== eventDate);
  return starts.map(({ time, date }) => ({
    time: time && formatTime(time, language),
    date: dated ? shortDay(date, language) : "",
  }));
}

/** The schedule as printed, without the events the host left out; null with none left. */
export function printedSchedule(
  { hiddenEvents }: Pick<ConcertinaSettings, "hiddenEvents">,
  { schedule }: Pick<PaperContent, "schedule">,
): PaperContent["schedule"] {
  if (!schedule) return null;
  const days = schedule.days
    .map((day) => ({
      ...day,
      items: day.items.filter(({ id }) => !hiddenEvents.includes(id)),
    }))
    .filter(({ items }) => items.length > 0);
  return days.length > 0 ? { ...schedule, days } : null;
}

/** The settings with one event left out or put back; those no longer online go. */
export function withEvent(
  settings: ConcertinaSettings,
  { schedule }: Pick<PaperContent, "schedule">,
  id: string,
  on: boolean,
): ConcertinaSettings {
  const online = schedule?.days.flatMap(({ items }) => items) ?? [];
  return {
    ...settings,
    hiddenEvents: leftOut(online, settings.hiddenEvents, id, on),
  };
}

/** What is left off the card, of what is online, with one switched on or off. */
function leftOut(
  online: { id: string }[],
  hidden: string[],
  id: string,
  on: boolean,
): string[] {
  const left = online
    .map((each) => each.id)
    .filter((each) => (each === id ? !on : hidden.includes(each)));
  return [...new Set(left)];
}

/** The contacts as printed, without the ones the host left out; null with none left. */
export function printedContact(
  { hiddenPeople = [] }: Pick<ConcertinaSettings, "hiddenPeople">,
  { contact }: Pick<PaperContent, "contact">,
): PaperContent["contact"] {
  if (!contact) return null;
  const people = contact.people.filter(({ id }) => !hiddenPeople.includes(id));
  return people.length > 0 ? { ...contact, people } : null;
}

/** The settings with one contact left out or put back; those no longer online go. */
export function withPerson(
  settings: ConcertinaSettings,
  { contact }: Pick<PaperContent, "contact">,
  id: string,
  on: boolean,
): ConcertinaSettings {
  return {
    ...settings,
    hiddenPeople: leftOut(
      contact?.people ?? [],
      settings.hiddenPeople ?? [],
      id,
      on,
    ),
  };
}

/** The pages' titles on the card: the host's once edited, until then `content`'s. */
export function cardTitles(
  settings: Partial<ConcertinaSettings>,
  content: PaperContent,
) {
  return {
    locationTitle: settings.locationTitle ?? content.location.heading,
    scheduleTitle: settings.scheduleTitle ?? content.schedule?.heading ?? "",
    contactTitle: settings.contactTitle ?? content.contact?.heading ?? "",
    replyTitle: settings.replyTitle ?? content.reply.heading,
  };
}

/** The helpful notes the card has: the host's own once edited, until then the invitation's. */
export function noteTexts(
  settings: Pick<ConcertinaSettings, "noteTexts">,
  content: Pick<PaperContent, "notes">,
): PaperNote[] {
  return settings.noteTexts ?? content.notes;
}

/** They as printed: one emptied or switched off is left out, the colours go with the first. */
export function printedNotes(
  settings: Pick<ConcertinaSettings, "noteTexts" | "noteColors">,
  content: Pick<PaperContent, "notes" | "swatches">,
): (PaperNote & { swatches?: PaperSwatches })[] {
  const { swatches } = content;
  return noteTexts(settings, content)
    .map((note, index) =>
      settings.noteColors && swatches && index === 0
        ? { ...note, swatches }
        : note,
    )
    .filter(({ title, body, off }) => !off && (title.trim() || body.trim()));
}

/** What is wrong with a page as it is, if anything: the card can't be exported with it. */
export function pageProblem(
  id: PaperPageId,
  settings: ConcertinaSettings,
  content: PaperContent,
  fits: PaperFits,
) {
  if (fits[id] === null) return "overflows";
  if ((id === "text" || id === "textLocation") && !settings.text.trim()) {
    return "emptyText";
  }
  if (
    (id === "location" || id === "textLocation") &&
    content.location.places.length === 0
  ) {
    return "emptyLocation";
  }
  if (id === "schedule" && !printedSchedule(settings, content)) {
    return "emptySchedule";
  }
  if (id === "notes" && printedNotes(settings, content).length === 0) {
    return "emptyNotes";
  }
  if (id === "replyContact" && !printedContact(settings, content)) {
    return "emptyContact";
  }
  return null;
}

/** Why a page can't be picked: too much on it, the location's place taken by the text, or nothing left for page 3. */
type PaperBlock = "tooLong" | "needsLocation" | "nothingElse";

export interface PaperChoice<T extends PaperPageId> {
  value: T;
  blocked?: PaperBlock;
}

type Second = ConcertinaSettings["second"];
type Third = ConcertinaSettings["third"];
type Last = ConcertinaSettings["last"];
type Extra = Exclude<Third, "location">;

function choice<T extends PaperPageId>(
  value: T,
  blocked: PaperBlock | false | undefined,
): PaperChoice<T> {
  return blocked ? { value, blocked } : { value };
}

/** What page 3 can hold besides the location, in order: only what the invitation shows. */
function extras(content: PaperContent): Extra[] {
  const filled: Record<Extra, boolean> = {
    schedule: content.schedule !== null,
    notes: content.notes.length > 0,
  };
  return (["schedule", "notes"] as const).filter((id) => filled[id]);
}

const tooLong = (fits: PaperFits, id: PaperPageId) =>
  fits[id] === null && "tooLong";

/** Page 2. The location there needs something else for page 3. */
export function secondChoices(
  content: PaperContent,
  fits: PaperFits,
): PaperChoice<Second>[] {
  const nothingElse = extras(content).length === 0 && "nothingElse";
  return [
    { value: "text" },
    choice("textLocation", nothingElse || tooLong(fits, "textLocation")),
    choice("location", nothingElse),
  ];
}

/** Page 3: the location, after the text alone; else anything but the location. The schedule and the notes can be shortened once picked, so too long doesn't shut them out. */
export function thirdChoices(
  content: PaperContent,
  second: Second,
): PaperChoice<Third>[] {
  const others = extras(content).map((id) =>
    choice<Third>(id, second === "text" && "needsLocation"),
  );
  return second === "text" ? [{ value: "location" }, ...others] : others;
}

/** Page 4. Contacts can be left out once picked, so too long doesn't shut them out. */
export function lastChoices(content: PaperContent): PaperChoice<Last>[] {
  return content.contact
    ? [{ value: "reply" }, { value: "replyContact" }]
    : [{ value: "reply" }];
}

/** The card before the host touches it: the text, the location, the reply. */
export function startConcertina(content: PaperContent): ConcertinaSettings {
  return {
    tinted: true,
    second: "text",
    third: "location",
    last: "reply",
    text: content.text,
    times: [],
    noteColors: false,
    hiddenEvents: [],
  };
}

/** The settings a card opens with: the ones last saved, made to hold, else the start. */
export function openConcertina(
  saved: ConcertinaSettings | undefined,
  content: PaperContent,
): ConcertinaSettings {
  return saved ? settleConcertina(saved, content) : startConcertina(content);
}

/**
 * The host's picks made to hold: after another page changed, or once the
 * invitation no longer shows a section they had on the card. The location
 * ends up on it exactly once. A page grown too long stays: the host is told.
 */
export function settleConcertina(
  settings: ConcertinaSettings,
  content: PaperContent,
  fits: PaperFits = {},
): ConcertinaSettings {
  const others = extras(content);
  const last = content.contact ? settings.last : "reply";
  if (settings.second === "text" || others.length === 0) {
    return { ...settings, second: "text", third: "location", last };
  }
  const third =
    others.find((id) => id === settings.third) ??
    others.find((id) => fits[id] !== null) ??
    others[0];
  return { ...settings, third, last };
}

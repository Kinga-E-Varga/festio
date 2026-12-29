import { expect, test, vi } from "vitest";

/* The font pairs load their faces through `next/font`, which only runs in Next. */
vi.mock("@/lib/fonts", () => ({
  fonts: new Proxy({}, { get: () => ({ variable: "", style: {} }) }),
}));

import {
  cardTitles,
  lastChoices,
  missingTimes,
  pageProblem,
  paperContent,
  placeTimes,
  printedContact,
  printedNotes,
  printedPlaces,
  printedSchedule,
  secondChoices,
  settleConcertina,
  startConcertina,
  thirdChoices,
  withEvent,
  withGeneric,
  withPerson,
  withPlaceLabel,
  withTime,
  type PaperContent,
} from "@/lib/concertina";
import { loadLibrary } from "@/modular";
import { groups } from "@/modular/content";
import { setValue } from "@/modular/fields";
import { initialState, setSectionOn } from "@/modular/state";
import type { ModularState } from "@/types/modular";
import type { ConcertinaSettings } from "@/types/print";
import { template as coastalFun } from "@/templates/modular/coastal-fun";
import { template as oliveGarden } from "@/templates/modular/olive-garden";

/*
 * The concertina card (the Signature printable): what of the invitation can
 * go on paper, and the pages the host may pick. The location is always on
 * the card and never twice.
 */

const library = loadLibrary();
const olive = initialState(oliveGarden, library, "en");
const contentOf = (state: ModularState) => paperContent(state, library, "en");

/** Everything there, everything fitting; each test takes away what it needs. */
const FULL: PaperContent = {
  text: "Join us",
  location: {
    heading: "Where",
    places: [{ label: "Party", venue: "Hall", address: "Main St 1" }],
  },
  schedule: {
    heading: "When",
    days: [
      {
        date: "",
        items: [{ id: "cake", time: "15:00", title: "Cake" }],
      },
    ],
  },
  notes: [{ title: "None, please", body: "" }],
  nextNote: null,
  swatches: null,
  reply: { heading: "Coming?" },
  contact: {
    heading: "Call",
    people: [{ id: "ana", role: "", name: "Ana", reach: "0700" }],
  },
};
const NOTHING_ELSE: PaperContent = {
  ...FULL,
  text: "",
  schedule: null,
  notes: [],
  contact: null,
};
const values = (choices: { value: string }[]) => choices.map((c) => c.value);
const open = (choices: { value: string; blocked?: string }[]) =>
  choices.filter((c) => !c.blocked).map((c) => c.value);

/* What of the invitation goes on paper. */

test("a two-part heading prints whole", () => {
  expect(contentOf(olive).schedule?.heading).toBe(
    "Come for the vows. Stay for the sunset.",
  );
});

test("every day of the schedule prints", () => {
  const days = contentOf(olive).schedule?.days ?? [];
  expect(days.map(({ items }) => items.length)).toEqual([1, 4, 1]);
  /* The date alone, as over the locations: no day names. */
  expect(days.map(({ date }) => date)).toEqual([
    "17 Sept",
    "18 Sept",
    "19 Sept",
  ]);
  expect(days[1].items[1]).toMatchObject({
    time: "3:30 pm",
    title: "The church ceremony",
  });
});

test("a section that is off prints nothing, its samples stay out", () => {
  expect(contentOf(olive).text).not.toBe("");
  expect(contentOf(setSectionOn(olive, "textbox", false)).text).toBe("");
});

test("a field the section's style doesn't show stays out", () => {
  /* Coastal Fun's reply (Bold band) has no second heading line; its sample is "We hope so." */
  const state = initialState(coastalFun, library, "en");
  expect(contentOf(state).reply.heading).toBe("Will you be there?");
  expect(contentOf(olive).reply.heading).toBe("Will you be there? We hope so.");
});

test("page 3's notes start as dress code and gifts, the host's own note next", () => {
  const both = contentOf(olive);
  expect(both.notes.map(({ title }) => title)).toEqual([
    "Summer by the sea, with a little Provençal ease",
    "Your presence is our present",
  ]);
  expect(both.notes[0].body).toContain("Think linen suits");
  expect(both.swatches?.label).toBe("A few colours we love");
  expect(both.nextNote?.title).toBe("Children are welcome");
  const noDress = contentOf(setValue(olive, "notes", "showDressCode", false));
  expect(noDress.notes).toHaveLength(1);
  expect(noDress.swatches).toBeNull();
});

test("without dress code and gifts, the notes start with the host's own", () => {
  const custom = contentOf(
    setValue(
      setValue(olive, "notes", "showDressCode", false),
      "notes",
      "showGifts",
      false,
    ),
  );
  expect(custom.notes.map(({ title }) => title)).toEqual([
    "Children are welcome",
  ]);
  expect(custom.nextNote).toBeNull();
});

test("on its own section, a note brings the section's line too, and its heading for a missing title", () => {
  const own = setSectionOn(olive, "dress-code", true);
  expect(contentOf(own).notes[0].body).toContain(
    "Comfortable shoes recommended",
  );
  const untitled = contentOf(setValue(own, "dress-code", "title", ""));
  expect(untitled.notes[0].title).toContain("Come as you feel.");
});

test("a dress code of colours alone keeps its own note, never the gifts'", () => {
  const blank = ["title", "body", "note"].reduce(
    (state, field) => setValue(state, "dress-code", field, ""),
    setSectionOn(olive, "dress-code", true),
  );
  const content = contentOf(blank);
  expect(content.notes.map(({ title }) => title)).toEqual([
    expect.stringContaining("Come as you feel."),
    "Your presence is our present",
  ]);
  expect(content.swatches).not.toBeNull();
});

test("the bank account never prints", () => {
  expect(JSON.stringify(olive)).toContain("FR76");
  expect(JSON.stringify(contentOf(olive))).not.toContain("FR76");
});

test("an emptied section has nothing to print", () => {
  expect(
    contentOf(setValue(olive, "schedule", "days", [])).schedule,
  ).toBeNull();
});

/* The pages the host may pick. */

test("text alone on page 2 makes page 3 the location", () => {
  expect(open(thirdChoices(FULL, "text"))).toEqual(["location"]);
});

test("with the location on page 2, page 3 never offers it", () => {
  for (const second of ["textLocation", "location"] as const) {
    expect(values(thirdChoices(FULL, second))).toEqual(["schedule", "notes"]);
  }
});

test("with nothing for page 3, only the text can take page 2", () => {
  expect(open(secondChoices(NOTHING_ELSE, {}))).toEqual(["text"]);
});

test("a page that doesn't fit is blocked, and says so", () => {
  expect(secondChoices(FULL, { textLocation: null })).toContainEqual({
    value: "textLocation",
    blocked: "tooLong",
  });
});

test("the contact is offered beside the reply only when there is one", () => {
  expect(values(lastChoices(FULL))).toEqual(["reply", "replyContact"]);
  expect(values(lastChoices(NOTHING_ELSE))).toEqual(["reply"]);
});

/* Where a card starts. */

test("starts with the text, the location and the reply, whatever else there is", () => {
  expect(startConcertina(FULL)).toEqual({
    tinted: true,
    second: "text",
    third: "location",
    last: "reply",
    text: "Join us",
    times: [],
    noteColors: false,
    hiddenEvents: [],
  });
  const bare = startConcertina(NOTHING_ELSE);
  expect([bare.second, bare.third, bare.last]).toEqual([
    "text",
    "location",
    "reply",
  ]);
});

const GENERIC = { text: "Come and celebrate", locationTitle: "The place" };

test("Festio's words stand in for a text and a location title the invitation lacks", () => {
  const untitled = { ...FULL.location, heading: "" };
  const filled = withGeneric(
    { ...FULL, text: "", location: untitled },
    GENERIC,
  );
  expect(startConcertina(filled).text).toBe("Come and celebrate");
  expect(cardTitles({}, filled).locationTitle).toBe("The place");
  /* Cleared by the host, it stays so. */
  expect(cardTitles({ locationTitle: "" }, filled).locationTitle).toBe("");
});

test("the invitation's own text and location title come before Festio's", () => {
  expect(withGeneric(FULL, GENERIC)).toEqual(FULL);
});

/* Saved choices, after the invitation changed. */

const SAVED: ConcertinaSettings = {
  tinted: false,
  second: "location",
  third: "schedule",
  last: "replyContact",
  text: "My own words",
  times: [],
  noteColors: false,
  hiddenEvents: [],
};

test("saved choices stay while the invitation still has them", () => {
  expect(settleConcertina(SAVED, FULL)).toEqual(SAVED);
});

test("a section gone from the invitation gives its page to the next one", () => {
  expect(
    settleConcertina(SAVED, { ...FULL, schedule: null, contact: null }),
  ).toEqual({ ...SAVED, third: "notes", last: "reply" });
});

test("with nothing left for page 3, the location moves there", () => {
  expect(settleConcertina(SAVED, NOTHING_ELSE)).toEqual({
    ...SAVED,
    second: "text",
    third: "location",
    last: "reply",
  });
});

test("the location is on the card exactly once, whatever was picked", () => {
  const seconds = ["text", "textLocation", "location"] as const;
  const thirds = ["location", "schedule", "notes"] as const;
  for (const content of [FULL, NOTHING_ELSE]) {
    for (const second of seconds) {
      for (const third of thirds) {
        const card = settleConcertina({ ...SAVED, second, third }, content);
        const times =
          Number(card.second !== "text") + Number(card.third === "location");
        expect(times, `${second} + ${third}`).toBe(1);
      }
    }
  }
});

/* Start times: asked of each location while the schedule isn't on the card. */

const CHURCH = { label: "Church", venue: "St Ana", address: "" };
const PARTY = { label: "Party", venue: "Hall", address: "Main St 1" };
const TWO: PaperContent = {
  ...FULL,
  location: { heading: "Where", places: [CHURCH, PARTY] },
};
const NO_SCHEDULE: ConcertinaSettings = { ...SAVED, third: "notes" };

test("without the schedule on the card, every location needs a time", () => {
  expect(missingTimes(NO_SCHEDULE, TWO)).toEqual([CHURCH, PARTY]);
  const one = withTime(NO_SCHEDULE, TWO, PARTY, { time: "18:00" });
  expect(missingTimes(one, TWO)).toEqual([CHURCH]);
  expect(
    missingTimes(withTime(one, TWO, CHURCH, { time: "15:30" }), TWO),
  ).toEqual([]);
});

test("with the schedule on the card no time is asked or printed, but it is kept", () => {
  const timed = withTime(NO_SCHEDULE, TWO, PARTY, { time: "18:00" });
  const scheduled = { ...timed, third: "schedule" } as const;
  expect(missingTimes(scheduled, TWO)).toEqual([]);
  expect(placeTimes(scheduled, TWO, "en", "2027-09-18")).toEqual([]);
  expect(
    placeTimes({ ...scheduled, third: "notes" }, TWO, "en", "2027-09-18"),
  ).toEqual([
    { date: "", time: "" },
    { date: "", time: "6:00 pm" },
  ]);
});

test("a time stays with its location when they change places", () => {
  const timed = withTime(NO_SCHEDULE, TWO, PARTY, { time: "18:00" });
  const swapped = {
    ...TWO,
    location: { heading: "Where", places: [PARTY, CHURCH] },
  };
  expect(placeTimes(timed, swapped, "ro", "2027-09-18")).toEqual([
    { date: "", time: "18:00" },
    { date: "", time: "" },
  ]);
});

test("an emptied time is missing again", () => {
  const timed = withTime(NO_SCHEDULE, TWO, PARTY, { time: "18:00" });
  expect(withTime(timed, TWO, PARTY, { time: "" }).times).toEqual([]);
});

test("no date prints while every location is on the event's day", () => {
  const timed = withTime(NO_SCHEDULE, TWO, CHURCH, {
    time: "16:00",
    date: "2027-09-17",
  });
  expect(placeTimes(timed, TWO, "en", "2027-09-18")[0]).toEqual({
    date: "17 Sept",
    time: "4:00 pm",
  });
  /* The event moved to that day since. */
  const moved = withTime(timed, TWO, PARTY, { date: "2027-09-17" });
  expect(
    placeTimes(moved, TWO, "en", "2027-09-17").map(({ date }) => date),
  ).toEqual(["", ""]);
});

test("one location on another day prints every location's date", () => {
  const timed = withTime(NO_SCHEDULE, TWO, CHURCH, {
    time: "16:00",
    date: "2027-09-17",
  });
  const dates = (eventDate: string) =>
    placeTimes(timed, TWO, "en", eventDate).map(({ date }) => date);
  expect(dates("2027-09-18")).toEqual(["17 Sept", "18 Sept"]);
});

test("two locations at the same place each keep a start of their own", () => {
  const hall = () => ({ label: "", venue: "Grand Hall", address: "" });
  const places = [hall(), hall()];
  const same = { ...FULL, location: { heading: "Where", places } };
  const first = withTime(NO_SCHEDULE, same, places[0], { time: "15:00" });
  expect(missingTimes(first, same)).toHaveLength(1);
  const both = withTime(first, same, places[1], { time: "19:00" });
  expect(
    placeTimes(both, same, "ro", "2027-09-18").map(({ time }) => time),
  ).toEqual(["15:00", "19:00"]);
});

test("a date set before its time is kept, and the time still missing", () => {
  const dated = withTime(NO_SCHEDULE, TWO, CHURCH, { date: "2027-09-17" });
  expect(missingTimes(dated, TWO)).toContain(CHURCH);
  const timed = withTime(dated, TWO, CHURCH, { time: "16:00" });
  expect(timed.times).toEqual([
    { place: "Church\nSt Ana", time: "16:00", date: "2027-09-17" },
  ]);
});

/* What happens at each location: the online words until the host writes the card's own. */

const labels = (settings: ConcertinaSettings, content: PaperContent) =>
  printedPlaces(settings, content).map(({ label }) => label);

test("a location says what happens there as online, until the host rewords it", () => {
  expect(printedPlaces(SAVED, TWO)).toEqual([CHURCH, PARTY]);
  const own = withPlaceLabel(SAVED, TWO, PARTY, "Dinner");
  expect(printedPlaces(own, TWO)).toEqual([
    CHURCH,
    { ...PARTY, label: "Dinner" },
  ]);
});

test("a location without it online can have one on the card", () => {
  const bare = { ...CHURCH, label: "" };
  const content = {
    ...FULL,
    location: { heading: "Where", places: [bare, PARTY] },
  };
  const own = withPlaceLabel(SAVED, content, bare, "Ceremony");
  expect(labels(own, content)).toEqual(["Ceremony", "Party"]);
});

test("emptied on the card, it stays empty", () => {
  for (const empty of ["", " "]) {
    const own = withPlaceLabel(SAVED, TWO, PARTY, empty);
    expect(labels(own, TWO)).toEqual(["Church", ""]);
  }
});

test("the card's own stays with its location, and leaves its start time alone", () => {
  const timed = withTime(NO_SCHEDULE, TWO, PARTY, { time: "18:00" });
  const own = withPlaceLabel(timed, TWO, PARTY, "Dinner");
  const swapped = {
    ...TWO,
    location: { heading: "Where", places: [PARTY, CHURCH] },
  };
  expect(labels(own, swapped)).toEqual(["Dinner", "Church"]);
  expect(missingTimes(own, TWO)).toEqual([CHURCH]);
});

test("a location reworded online takes the online words again", () => {
  const own = withPlaceLabel(SAVED, TWO, PARTY, "Dinner");
  const moved = { ...PARTY, venue: "Garden" };
  const content = {
    ...TWO,
    location: { heading: "Where", places: [CHURCH, moved] },
  };
  expect(labels(own, content)).toEqual(["Church", "Party"]);
  /* The next edit drops what was kept for the one that is gone. */
  expect(withPlaceLabel(own, content, CHURCH, "Mass").placeLabels).toEqual([
    { place: "Church\nSt Ana", label: "Mass" },
  ]);
});

/* Helpful notes: the online words until the host writes the card's own. */

test("the notes print the online words, then the host's own once edited", () => {
  const content = contentOf(olive);
  expect(printedNotes(SAVED, content)).toEqual(content.notes);
  const noteTexts = [{ title: "Black tie", body: "" }];
  expect(printedNotes({ ...SAVED, noteTexts }, content)).toEqual(noteTexts);
});

test("a note the host emptied leaves the card", () => {
  const books = { title: "Books", body: "" };
  const noteTexts = [{ title: " ", body: "" }, books];
  expect(printedNotes({ ...SAVED, noteTexts }, contentOf(olive))).toEqual([
    books,
  ]);
});

test("a note switched off leaves the card, its words kept", () => {
  const content = contentOf(olive);
  const [dress, gifts] = content.notes;
  const noteTexts = [{ ...dress, off: true }, gifts];
  expect(printedNotes({ ...SAVED, noteTexts }, content)).toEqual([gifts]);
});

test("the first note takes the colours, whatever it says; switched off, none does", () => {
  const content = contentOf(olive);
  const [dress, gifts] = content.notes;
  const swatchesOf = (noteTexts: typeof content.notes) =>
    printedNotes({ ...SAVED, noteColors: true, noteTexts }, content).map(
      ({ swatches }) => swatches,
    );
  expect(swatchesOf([gifts, dress])).toEqual([content.swatches, undefined]);
  expect(swatchesOf([{ ...dress, off: true }, gifts])).toEqual([undefined]);
});

test("the dress code's colours print only when switched on, under the first note", () => {
  const content = contentOf(olive);
  const printed = printedNotes({ ...SAVED, noteColors: true }, content);
  expect(printed.map(({ swatches }) => swatches)).toEqual([
    content.swatches,
    undefined,
  ]);
  expect(printedNotes(SAVED, content).some((note) => "swatches" in note)).toBe(
    false,
  );
});

/* The schedule: every event until the host leaves some out. */

test("an event switched off leaves the card, its day with its last one", () => {
  const content = contentOf(olive);
  const [friday, saturday] = content.schedule?.days ?? [];
  const less = withEvent(SAVED, content, friday.items[0].id, false);
  const least = withEvent(less, content, saturday.items[0].id, false);
  const days = printedSchedule(least, content)?.days ?? [];
  expect(days.map(({ items }) => items.length)).toEqual([3, 1]);
  const back = withEvent(least, content, friday.items[0].id, true);
  expect(printedSchedule(back, content)?.days).toHaveLength(3);
});

test("an event reworded online prints again", () => {
  const content = contentOf(olive);
  const [friday] = content.schedule?.days ?? [];
  const less = withEvent(SAVED, content, friday.items[0].id, false);
  expect(printedSchedule(less, content)?.days).toHaveLength(2);
  const days = structuredClone(groups(olive.values.schedule, "days"));
  days[0].items[0].title = "Drinks on the pier";
  const reworded = contentOf(setValue(olive, "schedule", "days", days));
  expect(printedSchedule(less, reworded)?.days[0].items[0].title).toBe(
    "Drinks on the pier",
  );
});

/* The contacts: every person until the host leaves some out. */

const ANA = { id: "ana", role: "", name: "Ana", reach: "0700" };
const DAN = { id: "dan", role: "Best man", name: "Dan", reach: "0711" };
const PAIR: PaperContent = {
  ...FULL,
  contact: { heading: "Call", people: [ANA, DAN] },
};

test("a contact switched off leaves the card, and comes back switched on", () => {
  expect(printedContact(SAVED, PAIR)?.people).toEqual([ANA, DAN]);
  const less = withPerson(SAVED, PAIR, "ana", false);
  expect(printedContact(less, PAIR)?.people).toEqual([DAN]);
  const back = withPerson(less, PAIR, "ana", true);
  expect(printedContact(back, PAIR)?.people).toEqual([ANA, DAN]);
});

test("with every contact switched off, there is none to print", () => {
  const less = withPerson(SAVED, PAIR, "ana", false);
  expect(printedContact(withPerson(less, PAIR, "dan", false), PAIR)).toBeNull();
});

test("a contact whose number changed online prints again", () => {
  const shown = {
    ...olive,
    sections: olive.sections.map((each) =>
      each.section === "contact" ? { ...each, on: true } : each,
    ),
  };
  const phone = (number: string) =>
    contentOf(
      setValue(shown, "contact", "people", [
        { role: "", name: "Ana", phone: number, email: "" },
      ]),
    );
  const before = phone("0700");
  const id = before.contact?.people[0].id ?? "";
  const less = withPerson(SAVED, before, id, false);
  expect(printedContact(less, before)).toBeNull();
  expect(printedContact(less, phone("0722"))?.people).toHaveLength(1);
});

/* What stops an export. */

test("a page with nothing on it, or too much, is a problem", () => {
  const problem = (
    id: Parameters<typeof pageProblem>[0],
    settings: Partial<ConcertinaSettings> = {},
    content = FULL,
  ) => pageProblem(id, { ...SAVED, ...settings }, content, {});
  for (const id of ["text", "textLocation", "schedule", "notes", "reply"])
    expect(problem(id as "text"), id).toBeNull();
  expect(problem("textLocation", { text: " " })).toBe("emptyText");
  expect(problem("schedule", { hiddenEvents: ["cake"] })).toBe("emptySchedule");
  expect(problem("notes", { noteTexts: [] })).toBe("emptyNotes");
  expect(problem("replyContact")).toBeNull();
  expect(problem("replyContact", { hiddenPeople: ["ana"] })).toBe(
    "emptyContact",
  );
  const nowhere = { ...FULL, location: { heading: "Where", places: [] } };
  expect(problem("location", {}, nowhere)).toBe("emptyLocation");
  expect(problem("textLocation", {}, nowhere)).toBe("emptyLocation");
  expect(pageProblem("notes", SAVED, FULL, { notes: null })).toBe("overflows");
});

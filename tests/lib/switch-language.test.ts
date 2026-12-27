import { expect, test } from "vitest";
import { switchCardLanguage } from "@/lib/invitation";
import { initialState, switchModularLanguage } from "@/modular/state";
import type {
  ModularLibrary,
  ModularTemplate,
  SectionDefinition,
} from "@/types/modular";

/* A simple invitation's fields: two phrases in every language, one plain sample. */
const FIELDS = [
  { id: "line", fallback: { en: "Join us", ro: "Vino", hu: "Gyere" } },
  { id: "note", fallback: { en: "Dress up", ro: "Elegant", hu: "Elegáns" } },
  { id: "names", fallback: "Ana & Bo" },
];

test("a simple invitation's untouched words take the new language", () => {
  const values = {
    date: "2030-06-15",
    line: "Join us",
    note: "Dress up",
    names: "Ana & Bo",
  };
  expect(switchCardLanguage(FIELDS, values, "en", "hu")).toEqual({
    date: "2030-06-15",
    line: "Gyere",
    note: "Elegáns",
    names: "Ana & Bo",
  });
});

test("a simple invitation's own words stay, an emptied one too", () => {
  const values = {
    date: "2030-06-15",
    line: "Our party",
    note: "",
    names: "Eva",
  };
  expect(switchCardLanguage(FIELDS, values, "en", "ro")).toEqual(values);
});

/* One modular section: a heading, a note and a list of places, with samples in two languages. */
const LABEL = { en: "x", ro: "x", hu: "x" };
const S: SectionDefinition = {
  id: "s",
  name: LABEL,
  required: false,
  order: 0,
  variants: [
    { id: "a", name: LABEL, shows: ["heading", "note", "places.name"] },
  ],
  fields: [
    { id: "heading", label: LABEL, type: "text", maxLength: 40 },
    { id: "note", label: LABEL, type: "text", maxLength: 40 },
    {
      id: "places",
      label: LABEL,
      type: "list",
      maxItems: 3,
      item: [{ id: "name", label: LABEL, type: "text", maxLength: 40 }],
    },
  ],
};
const TEMPLATE: ModularTemplate = {
  kind: "modular",
  package: "signature",
  eventTypes: [],
  styles: ["minimal"],
  id: "tpl",
  name: "Tpl",
  palette: "p1",
  fontPair: "f1",
  sections: [{ section: "s", variant: "a" }],
  values: {
    s: {
      heading: { en: "Welcome", ro: "Bine ați venit", hu: "Üdv" },
      note: { en: "Note", ro: "Notă", hu: "Jegyzet" },
      places: [{ name: { en: "Garden", ro: "Grădină", hu: "Kert" } }],
    },
  },
};
const LIBRARY: ModularLibrary = {
  palettes: [],
  fontPairs: [],
  patterns: [],
  sections: [S],
  templates: [TEMPLATE],
};

test("a modular invitation's untouched samples take the new language, a list whole", () => {
  const state = initialState(TEMPLATE, LIBRARY, "en");
  const next = switchModularLanguage(state, TEMPLATE, LIBRARY, "en", "ro");
  expect(next.values.s).toEqual({
    heading: "Bine ați venit",
    note: "Notă",
    places: [{ name: "Grădină" }],
  });
});

test("a modular invitation's own words and look stay", () => {
  const start = initialState(TEMPLATE, LIBRARY, "en");
  const state = {
    ...start,
    palette: "p9",
    envelope: false,
    values: {
      s: { ...start.values.s, note: "Ours", places: [{ name: "Home" }] },
    },
  };
  const next = switchModularLanguage(state, TEMPLATE, LIBRARY, "en", "hu");
  expect(next.palette).toBe("p9");
  expect(next.envelope).toBe(false);
  expect(next.values.s).toEqual({
    heading: "Üdv",
    note: "Ours",
    places: [{ name: "Home" }],
  });
});

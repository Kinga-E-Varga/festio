import { expect, test } from "vitest";
import { palette } from "@/modular/palettes/linen";
import { section as cover } from "@/modular/sections/cover";
import { section as footer } from "@/modular/sections/footer";
import { section as header } from "@/modular/sections/header";
import { section as notes } from "@/modular/sections/notes";
import { guestDesign } from "@/modular/state";
import type { FontPair, ModularDesign } from "@/types/modular";

/*
 * The guest page sends a modular invitation's design to the browser. A
 * saved card holds every section's values, on or off: only the sections on
 * the page, and those they read (Helpful notes reads Dress code and Gifts,
 * the footer reads the header), may go. Expected keys worked out by hand.
 */

const ON = [header, cover, notes, footer].map((definition) => ({
  definition,
  variant: definition.variants[0].id,
}));

/* Only compared by identity: no face is drawn here. */
const PAIR = { id: "pair" } as FontPair;

const DESIGN: ModularDesign = {
  palette,
  fontPair: PAIR,
  pattern: null,
  corners: "soft",
  envelope: true,
  sections: ON,
  values: {
    header: { markText: "Ioana & Radu" },
    cover: { namesStart: "Ioana" },
    notes: { heading: "Good to know" },
    "dress-code": { heading: "Dress code" },
    gifts: { heading: "Gifts" },
    footer: { heading: "See you there" },
    people: { heading: "A hidden draft" },
    story: { heading: "Not on the page" },
  },
};

test("keeps the values of the sections that are on", () => {
  const keys = Object.keys(guestDesign(DESIGN).values);
  for (const id of ["header", "cover", "notes", "footer"]) {
    expect(keys).toContain(id);
  }
});

test("keeps the values a section on the page reads, even when that one is off", () => {
  const keys = Object.keys(guestDesign(DESIGN).values);
  expect(keys).toContain("dress-code");
  expect(keys).toContain("gifts");
});

test("drops the values of a section that is off and read by none", () => {
  const keys = Object.keys(guestDesign(DESIGN).values);
  expect(keys).not.toContain("people");
  expect(keys).not.toContain("story");
});

test("keeps exactly those sections' values, unchanged", () => {
  const { values } = guestDesign(DESIGN);
  expect(Object.keys(values).sort()).toEqual([
    "cover",
    "dress-code",
    "footer",
    "gifts",
    "header",
    "notes",
  ]);
  expect(values.cover).toBe(DESIGN.values.cover);
});

test("keeps the header's values for the footer, which reads them, when the header is off", () => {
  const withoutHeader = { ...DESIGN, sections: ON.slice(1) };
  expect(Object.keys(guestDesign(withoutHeader).values)).toContain("header");
});

test("changes nothing else", () => {
  const result = guestDesign(DESIGN);
  expect(result.palette).toBe(DESIGN.palette);
  expect(result.fontPair).toBe(DESIGN.fontPair);
  expect(result.pattern).toBe(DESIGN.pattern);
  expect(result.corners).toBe(DESIGN.corners);
  expect(result.envelope).toBe(DESIGN.envelope);
  expect(result.sections).toBe(DESIGN.sections);
});

import { describe, expect, test, vi } from "vitest";

/* The templates load their faces through `next/font`, which only runs in Next. */
vi.mock("@/lib/fonts", () => ({
  fonts: new Proxy({}, { get: () => ({ variable: "", style: {} }) }),
}));

import { EVENT_KINDS } from "@/db/limits";
import { loadLibrary } from "@/modular";
import { simpleTemplates } from "@/templates";
import {
  COLOR_FAMILIES,
  GALLERY_KINDS,
  NAV_KINDS,
  STYLES,
  filterQuery,
  kindHref,
  matchesFilters,
  parseFilters,
  type GalleryEntry,
} from "@/lib/gallery";

/* Expected values from the spec (`template-gallery.md`), worked out by hand. */

const OLIVE: GalleryEntry = {
  id: "olive-garden",
  name: "Olive Garden",
  type: "modular",
  package: "custom",
  eventTypes: ["wedding"],
  styles: ["botanical", "rustic"],
  colors: ["green", "brown"],
  dark: false,
  swatches: [],
};
const OTHER: GalleryEntry = { ...OLIVE, eventTypes: ["other"] };
/* On a dark ground, its two colours gold and blue (Noir's). */
const NIGHT: GalleryEntry = { ...OLIVE, colors: ["gold", "blue"], dark: true };

const params = (query: string) => new URLSearchParams(query);

describe("parseFilters", () => {
  test("reads the filters from the address", () => {
    expect(parseFilters(params("kind=wedding&type=modular"))).toEqual({
      kind: "wedding",
      type: "modular",
    });
  });

  test("drops values it doesn't know", () => {
    expect(
      parseFilters(params("kind=graduation&price=cheap&color=green")),
    ).toEqual({ color: "green" });
  });

  test("every event kind is a choice, the less common ones too", () => {
    expect(parseFilters(params("kind=reunion"))).toEqual({ kind: "reunion" });
    /* Other is every event: no choice of its own. */
    expect(parseFilters(params("kind=other"))).toEqual({});
  });

  test("colour: the eight families and Dark; White and Beige are gone", () => {
    expect(parseFilters(params("color=orange"))).toEqual({ color: "orange" });
    expect(parseFilters(params("color=dark"))).toEqual({ color: "dark" });
    expect(parseFilters(params("color=white"))).toEqual({});
    expect(parseFilters(params("color=beige"))).toEqual({});
  });

  test("takes the first of a repeated filter", () => {
    expect(parseFilters(params("style=bold&style=minimal"))).toEqual({
      style: "bold",
    });
  });

  test("no filters: an empty set", () => {
    expect(parseFilters(params(""))).toEqual({});
  });
});

describe("matchesFilters", () => {
  test("no filters: every template, one tagged for no gallery kind too", () => {
    expect(matchesFilters(OLIVE, {})).toBe(true);
    expect(matchesFilters(OTHER, {})).toBe(true);
  });

  test("event kind", () => {
    expect(matchesFilters(OLIVE, { kind: "wedding" })).toBe(true);
    expect(matchesFilters(OLIVE, { kind: "birthday" })).toBe(false);
  });

  test("type and price", () => {
    expect(matchesFilters(OLIVE, { type: "simple" })).toBe(false);
    expect(matchesFilters(OLIVE, { price: "custom" })).toBe(true);
    expect(matchesFilters(OLIVE, { price: "free" })).toBe(false);
  });

  test("colour and style", () => {
    expect(matchesFilters(OLIVE, { color: "brown" })).toBe(true);
    expect(matchesFilters(OLIVE, { color: "blue" })).toBe(false);
    expect(matchesFilters(OLIVE, { style: "rustic" })).toBe(true);
    expect(matchesFilters(OLIVE, { style: "bold" })).toBe(false);
  });

  test("Dark: a template on a dark ground, whatever its two colours", () => {
    expect(matchesFilters(NIGHT, { color: "dark" })).toBe(true);
    expect(matchesFilters(OLIVE, { color: "dark" })).toBe(false);
    expect(matchesFilters(NIGHT, { color: "gold" })).toBe(true);
  });

  test("every filter must match", () => {
    const filters = {
      kind: "wedding",
      style: "rustic",
      color: "green",
    } as const;
    expect(matchesFilters(OLIVE, filters)).toBe(true);
    expect(matchesFilters(OLIVE, { ...filters, type: "simple" })).toBe(false);
  });
});

describe("filterQuery", () => {
  test("empty without filters", () => {
    expect(filterQuery({})).toBe("");
  });

  test("in a fixed order", () => {
    expect(filterQuery({ style: "bold", kind: "wedding" })).toBe(
      "?kind=wedding&style=bold",
    );
  });
});

describe("event kinds", () => {
  test("the Event filter: every kind but Other once, the most popular first", () => {
    expect(GALLERY_KINDS).toEqual([
      "wedding",
      "birthday",
      "christening",
      "kidsParty",
      "engagement",
      "bachelorParty",
      "dinnerParty",
      "reunion",
    ]);
    expect([...GALLERY_KINDS].sort()).toEqual(
      EVENT_KINDS.filter((kind) => kind !== "other").sort(),
    );
  });

  test("the nav's dropdown: the four most popular", () => {
    expect(NAV_KINDS).toEqual([
      "wedding",
      "birthday",
      "christening",
      "kidsParty",
    ]);
  });
});

describe("kindHref", () => {
  test("the gallery, filtered or not", () => {
    expect(kindHref()).toBe("/templates");
    expect(kindHref("kidsParty")).toBe("/templates?kind=kidsParty");
  });
});

describe("tags", () => {
  /* At least one and at most `max`, from the gallery's lists, none twice. */
  function checkTags(
    tags: readonly string[],
    allowed: readonly string[],
    max: number,
  ) {
    expect(tags.length).toBeGreaterThanOrEqual(1);
    expect(tags.length).toBeLessThanOrEqual(max);
    expect(new Set(tags).size).toBe(tags.length);
    for (const tag of tags) expect(allowed).toContain(tag);
  }

  test("every palette has 1 or 2 colour families", () => {
    for (const palette of loadLibrary().palettes) {
      checkTags(palette.colorFamilies, Object.keys(COLOR_FAMILIES), 2);
    }
  });

  test("every template has 1 to 3 styles; a simple one 1 or 2 colours too", () => {
    for (const template of loadLibrary().templates) {
      checkTags(template.styles, STYLES, 3);
    }
    for (const { template } of simpleTemplates()) {
      checkTags(template.styles, STYLES, 3);
      checkTags(template.colorFamilies, Object.keys(COLOR_FAMILIES), 2);
    }
  });
});

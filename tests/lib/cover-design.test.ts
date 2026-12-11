import { expect, test, vi } from "vitest";

/* The font pairs load their faces through `next/font`, which only runs in Next. */
vi.mock("@/lib/fonts", () => ({
  fonts: new Proxy({}, { get: () => ({ variable: "", style: {} }) }),
}));

import { loadLibrary } from "@/modular";
import { coverDesign, initialState } from "@/modular/state";
import { template as oliveGarden } from "@/templates/modular/olive-garden";

/* A template's picture (the gallery, the Overview): its cover alone, no envelope. */

const library = loadLibrary();
const state = initialState(oliveGarden, library, "en");

test("keeps the cover alone", () => {
  expect(
    coverDesign(state, library)?.sections.map(
      ({ definition }) => definition.id,
    ),
  ).toEqual(["cover"]);
});

test("draws no envelope", () => {
  expect(coverDesign(state, library)?.envelope).toBe(false);
});

test("nothing when the design can't be resolved", () => {
  expect(coverDesign({ ...state, palette: "nope" }, library)).toBeNull();
});

test("carries only the cover's own words, not the other sections'", () => {
  /* Olive Garden starts with a location and a reply form; the picture shows neither. */
  expect(Object.keys(state.values)).toEqual(
    expect.arrayContaining(["location", "rsvp"]),
  );
  const values = Object.keys(coverDesign(state, library)?.values ?? {});
  expect(values).toContain("cover");
  expect(values).not.toContain("location");
  expect(values).not.toContain("rsvp");
});

import { expect, test, vi } from "vitest";

/* The templates load their faces through `next/font`, which only runs in Next. */
vi.mock("@/lib/fonts", () => ({
  fonts: new Proxy({}, { get: () => ({ variable: "", style: {} }) }),
}));

import { loadLibrary } from "@/modular";
import { galleryItems } from "@/templates/gallery";

/* Every template, simple and modular, found by itself; expected values from the template files. */

const items = galleryItems(loadLibrary(), "en");
const entries = items.map((item) => item.entry);
const entry = (id: string) => entries.find((e) => e.id === id);

test("every template once, by name", () => {
  expect(entries.map((e) => e.name)).toEqual([
    "Coastal Fun",
    "Olive Garden",
    "Wolf Dance",
  ]);
});

test("a modular template's colours are its palette's", () => {
  expect(entry("olive-garden")?.colors).toEqual(["green", "brown"]);
  expect(entry("olive-garden")?.dark).toBe(false);
  expect(entry("olive-garden")?.type).toBe("modular");
});

test("a simple template's own tags", () => {
  expect(entry("wolf-dance")).toMatchObject({
    type: "simple",
    package: "free",
    colors: ["green", "brown"],
    styles: ["playful", "rustic"],
    dark: false,
  });
});

test("a modular template that can't be drawn (its palette missing) is left out, the rest listed", () => {
  const library = loadLibrary();
  const withoutSunbaked = {
    ...library,
    palettes: library.palettes.filter(({ id }) => id !== "sunbaked"),
  };
  expect(
    galleryItems(withoutSunbaked, "en").map(({ entry }) => entry.name),
  ).toEqual(["Olive Garden", "Wolf Dance"]);
});

test("a modular template is Dark when its palette is", () => {
  const library = loadLibrary();
  const onNoir = {
    ...library,
    templates: library.templates.map((template) =>
      template.id === "olive-garden"
        ? { ...template, palette: "noir" }
        : template,
    ),
  };
  const olive = galleryItems(onNoir, "en").find(
    ({ entry }) => entry.id === "olive-garden",
  )?.entry;
  expect(olive).toMatchObject({ colors: ["gold", "blue"], dark: true });
});

test("a modular template's swatches: its palette's two grounds, main, second and third colours, text", () => {
  /* Linen's surface, surface-alt, accent, secondary, tertiary, ink. */
  expect(entry("olive-garden")?.swatches).toEqual([
    "#f0ede4",
    "#dfdbcc",
    "#4f5b30",
    "#7a4d47",
    "#c4a59b",
    "#282a22",
  ]);
});

test("a simple template's swatches: the first six colours of its own palette, as many as a modular one", () => {
  /* Wolf Dance's color1 to color6. */
  expect(entry("wolf-dance")?.swatches).toEqual([
    "#473130",
    "#adbd8f",
    "#fefce5",
    "#b5a58e",
    "#788a5c",
    "#d88e5f",
  ]);
});

test("each card carries its picture: a modular one its cover alone, a simple one its own file", () => {
  const item = (id: string) => items.find(({ entry }) => entry.id === id);
  const olive = item("olive-garden")?.picture;
  expect(olive?.kind).toBe("modular");
  if (olive?.kind === "modular") {
    expect(
      olive.design.sections.map(({ definition }) => definition.id),
    ).toEqual(["cover"]);
  }
  const wolf = item("wolf-dance")?.picture;
  expect(wolf?.kind).toBe("simple");
  if (wolf?.kind === "simple")
    expect(wolf.module.template.id).toBe("wolf-dance");
});

import type { GalleryEntry } from "@/lib/gallery";
import type { Language } from "@/lib/language";
import { coverDesign, initialState } from "@/modular/state";
import type { Palette, SimpleTemplateModule } from "@/types/invitation";
import type {
  ModularDesign,
  ModularLibrary,
  ModularPalette,
} from "@/types/modular";
import { simpleTemplates } from ".";

/** A modular palette on a card: its two grounds, main, second and third colour, text. */
const SWATCH_ROLES = [
  "surface",
  "surface-alt",
  "accent",
  "secondary",
  "tertiary",
  "ink",
] as const satisfies readonly (keyof ModularPalette["colors"])[];

/** What a card's picture is drawn from. */
export type GalleryPicture =
  | { kind: "simple"; module: SimpleTemplateModule }
  | { kind: "modular"; design: ModularDesign };

/** One card of the gallery: what it lists and what its picture is drawn from, together. */
export interface GalleryItem {
  entry: GalleryEntry;
  picture: GalleryPicture;
}

/**
 * Every template as the gallery shows it, simple and modular, by name. A
 * modular one's picture is its cover from its own preset, in `language`, and
 * its colours, and whether it is Dark, are its palette's. One whose design
 * can't be drawn (a palette that names nothing, …) is left out, here only:
 * the template check fails on it in `npm test`.
 */
export function galleryItems(
  library: ModularLibrary,
  language: Language,
): GalleryItem[] {
  const simple = simpleTemplates().map((module): GalleryItem => {
    const { template } = module;
    return {
      entry: {
        id: template.id,
        name: template.name,
        type: "simple",
        package: template.package,
        eventTypes: template.eventTypes,
        styles: template.styles,
        colors: template.colorFamilies,
        dark: template.scheme === "dark",
        swatches: simpleSwatches(template.palette),
      },
      picture: { kind: "simple", module },
    };
  });
  const modular = library.templates.flatMap((template): GalleryItem[] => {
    const design = coverDesign(
      initialState(template, library, language),
      library,
    );
    if (!design) return [];
    const { palette } = design;
    return [
      {
        entry: {
          id: template.id,
          name: template.name,
          type: "modular",
          package: template.package,
          eventTypes: template.eventTypes,
          styles: template.styles,
          colors: palette.colorFamilies,
          dark: palette.scheme === "dark",
          swatches: SWATCH_ROLES.map((role) => palette.colors[role]),
        },
        picture: { kind: "modular", design },
      },
    ];
  });
  return [...simple, ...modular].sort((a, b) =>
    a.entry.name.localeCompare(b.entry.name),
  );
}

/**
 * A simple palette on a card: its first colours, as many as a modular one
 * shows, in its file's order. Its slots carry no roles to pick by.
 */
function simpleSwatches(palette: Palette): string[] {
  return Object.values(palette)
    .filter((color): color is string => typeof color === "string")
    .slice(0, SWATCH_ROLES.length);
}

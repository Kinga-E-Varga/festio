import { PACKAGES } from "@/lib/packages";
import type { EventKind, PackageId } from "@/types/dashboard";

/**
 * The template gallery's lists and filters (`/templates`). Plain, safe in
 * the browser: the filters run there, over the cards the page sent.
 */

/** The Event filter's choices: every event kind but Other (which is every event), the most popular first. */
export const GALLERY_KINDS = [
  "wedding",
  "birthday",
  "christening",
  "kidsParty",
  "engagement",
  "bachelorParty",
  "dinnerParty",
  "reunion",
] as const satisfies readonly EventKind[];
export type GalleryKind = (typeof GALLERY_KINDS)[number];

/** The landing nav's Invitations dropdown: the four most popular, kept short. */
export const NAV_KINDS = GALLERY_KINDS.slice(0, 4);

/** A template's look, set in its own file (up to 3, `StyleTags`). */
export const STYLES = [
  "elegant",
  "romantic",
  "minimal",
  "modern",
  "playful",
  "rustic",
  "botanical",
  "bold",
] as const;
export type Style = (typeof STYLES)[number];

/**
 * The colour families, set on a palette (up to 2): its two main colours, the
 * accent and the secondary, never the ground. Each with the swatch the Colour
 * filter shows: invitation colours, not the app's.
 */
export const COLOR_FAMILIES = {
  red: "#b8333f",
  pink: "#e48aa6",
  orange: "#d9733a",
  gold: "#d9b13f",
  green: "#6f8f5a",
  blue: "#4f6f9a",
  purple: "#7d5a98",
  brown: "#7a5236",
} as const;
export type ColorFamily = keyof typeof COLOR_FAMILIES;

/**
 * The Colour filter's choices: the families, then Dark, which nobody tags: a
 * template is Dark when its palette's scheme is.
 */
export const COLOR_CHOICES = { ...COLOR_FAMILIES, dark: "#26242b" } as const;
export type ColorChoice = keyof typeof COLOR_CHOICES;

/** One or two tags, checked by TypeScript. */
export type Tags<T> = readonly [T] | readonly [T, T];

/** A template's styles: one to three, checked by TypeScript. */
export type StyleTags = Tags<Style> | readonly [Style, Style, Style];

export const TEMPLATE_TYPES = ["simple", "modular"] as const;
export type TemplateType = (typeof TEMPLATE_TYPES)[number];

/** Every package, in its own order (`PACKAGES`). */
const PRICES = Object.keys(PACKAGES) as PackageId[];

/** What the gallery knows of a template: enough to filter and label its card. */
export interface GalleryEntry {
  id: string;
  name: string;
  type: TemplateType;
  package: PackageId;
  eventTypes: readonly EventKind[];
  styles: readonly Style[];
  colors: readonly ColorFamily[];
  /** On a dark ground: the Colour filter's Dark. */
  dark: boolean;
  /** The colours its card shows on hover, as hex. */
  swatches: readonly string[];
}

export interface GalleryFilters {
  kind?: GalleryKind;
  type?: TemplateType;
  price?: PackageId;
  color?: ColorChoice;
  style?: Style;
}

export type FilterKey = keyof GalleryFilters;

/** Each filter's options, in the order the address and the bar list them. */
export const FILTER_OPTIONS = {
  kind: GALLERY_KINDS,
  type: TEMPLATE_TYPES,
  price: PRICES,
  color: Object.keys(COLOR_CHOICES) as ColorChoice[],
  style: STYLES,
} as const satisfies {
  [K in FilterKey]-?: readonly NonNullable<GalleryFilters[K]>[];
};

export const FILTER_KEYS = Object.keys(FILTER_OPTIONS) as FilterKey[];

/** The filters in an address; a value the gallery doesn't offer counts as no filter. */
export function parseFilters(params: URLSearchParams): GalleryFilters {
  const filters: Record<string, string> = {};
  for (const key of FILTER_KEYS) {
    const value = params.get(key);
    if (value && (FILTER_OPTIONS[key] as readonly string[]).includes(value)) {
      filters[key] = value;
    }
  }
  return filters as GalleryFilters;
}

/** Whether a template passes every filter set. */
export function matchesFilters(
  entry: GalleryEntry,
  filters: GalleryFilters,
): boolean {
  const { kind, type, price, color, style } = filters;
  return (
    (!kind || entry.eventTypes.includes(kind)) &&
    (!type || entry.type === type) &&
    (!price || entry.package === price) &&
    (!color ||
      (color === "dark" ? entry.dark : entry.colors.includes(color))) &&
    (!style || entry.styles.includes(style))
  );
}

/** The filters as an address's query, `""` without any. */
export function filterQuery(filters: GalleryFilters): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** The gallery's address, with one event kind picked or none. */
export function kindHref(kind?: GalleryKind): string {
  return `/templates${filterQuery({ kind })}`;
}

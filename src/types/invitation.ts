import type { z } from "zod";
import type { rsvpStatusSchema } from "@/db/schemas/common";
import type { GuestReplyInput } from "@/db/schemas/reply";
import type { SaveError } from "@/db/writes/save";
import type { LocalizedText } from "@/lib/language";
import type { ColorFamily, StyleTags, Tags } from "@/lib/gallery";
import type { ActionResult } from "@/types/actions";
import type { PackageId, EventKind } from "@/types/dashboard";
import type { EnvelopeColors } from "@/types/envelope";
import type { ModularTemplateModule, PaletteScheme } from "@/types/modular";

/** How deep the card's shadow is; `null` for none. */
export type CardShadow = "light" | "dark" | null;

/**
 * The five colours the RSVP chrome is styled from. Roles are positional and
 * load-bearing — the shared guest form reads them by number, so reordering a
 * template's palette restyles the form. Templates may grow more colours for
 * their own decoration later; these five are the contract.
 */
export interface Palette {
  /** RSVP panel bg*/
  color1: string;
  /** RSVP form accent text color */
  color2: string;
  /** RSVP form base text color */
  color3: string;
  /** RSVP form placeholder color */
  color4: string;
  /** RSVP form hover color */
  color5: string;
  /** RSVP form warning color */
  color6: string | null;
  /** OPTIONAL custom colors */
  color7: string | null;
  color8: string | null;
  color9: string | null;
  color10: string | null;
}

/**
 * Input types templates can ask for. Deliberately small — the full set is
 * still unsettled, so a template may only request what simple templates need.
 */
export type FieldType = "text" | "longText" | "date" | "time" | "dateFormat";

/**
 * Which surface a field's text is painted on, and so which group of the host's
 * editor it belongs to: the card itself, or the guest's reply panel beside it.
 * Absent means `card` — the common case, and what every field was before the
 * reply panel had any editable copy of its own.
 */
export type FieldScope = "card" | "rsvp";

/** One host-editable slot. The edit form is generated from these alone. */
export interface TemplateField {
  id: string;
  /**
   * What the host's edit form calls this slot. Editor chrome, so it is read
   * in the host's locale, never the invitation's.
   */
  label: LocalizedText;
  type: FieldType;
  /** Typed input only — a `dateFormat` choice has nothing to cap. */
  maxLength?: number;
  /**
   * Seeds the field when the event carries nothing for it. Guests read this
   * until the host types over it, so anything that is a phrase is declared in
   * every language; a name, an address or a format id stays a plain string.
   */
  fallback: LocalizedText;
  scope?: FieldScope;
}

/** The decorative strip where the RSVP surface meets the card. */
export type EdgeShape = "wavy" | "scalloped" | "plain";

/**
 * What shows behind the card — page padding, the RSVP bar/panel ground, and
 * any letterboxing where the scaled card doesn't fill its slot.
 *
 * - `solid` reuses one of the template's own five palette colours, so the
 *   ground never needs a colour of its own that could drift from the rest of
 *   the design.
 * - `image` is a texture the template file imports and ships with itself
 *   (a design asset baked into the template, not a host-uploaded photo —
 *   those go through Firebase Storage instead). `under` fills in behind it
 *   with a palette colour, for a pattern that isn't fully opaque.
 * - `pattern` points at a named class from the shared pattern library in
 *   `globals.css` (next to `.edge`), for a CSS-drawn motif more than one
 *   template might want to reuse.
 */
export type TemplateBackground =
  | { kind: "solid"; color: keyof Palette }
  | { kind: "image"; src: string; size?: string; under?: keyof Palette }
  | { kind: "pattern"; className: string };

/**
 * A colour a template hands to something outside the card: the name of one of
 * its own palette roles, so the two can never drift.
 */
export type TemplateColor = keyof Palette;

/**
 * The printable's two colours. A printed card is paper, not a screen: it has
 * one surface the host may tint and one ink on it, and neither maps onto the
 * RSVP chrome's roles — so a template names them here rather than the print
 * page reaching into the palette and picking.
 *
 * `background` is the tinted back of a flat card, and the inside of a folded
 * one; `ink` is the host's own lines printed on it; `edge` is what the card's
 * own edges are, so it runs past the cut line when it is printed.
 */
export interface TemplatePrint {
  background: TemplateColor;
  ink: TemplateColor;
  edge: TemplateColor;
}

/**
 * One font, declared once in `@/lib/fonts` and self-hosted at build time.
 * `className` applies the `next/font` variable class that defines `cssVar`;
 * `cssVar` is what the card and shared RSVP chrome write into `font-family`.
 */
export interface TemplateFont {
  className: string;
  cssVar: string;
}

/**
 * Fonts are template surface, like the palette: named by role, not by which
 * physical font fills it. The card and shared RSVP chrome read `--font-primary`
 * / `--font-secondary`; which font plays which role is the template's call.
 */
export interface TemplateFonts {
  primary: TemplateFont;
  secondary: TemplateFont;
}

/**
 * Everything the app knows about a template. One file exports one of these
 * plus its card, and nothing outside that file needs editing to add it.
 */
export interface InvitationTemplate {
  /** A fixed card the host edits text on. Modular templates are `ModularTemplate`. */
  kind: "simple";
  id: string;
  name: string;
  /**
   * The lowest package that can use this template. Simple templates are
   * `free` or `standard`; modular ones are `signature`. Signature unlocks them all.
   */
  package: PackageId;
  /** Event kinds this design suits — a recommendation, not a restriction. */
  eventTypes: EventKind[];
  /** The gallery's Style filter. */
  styles: StyleTags;
  /**
   * The gallery's Colour filter: the families of the card's two main colours,
   * never its ground. Beside `palette`, not in it: every key of `Palette` is a
   * colour slot.
   */
  colorFamilies: Tags<ColorFamily>;
  /** Light or dark ground, as a palette's: dark, it is in the Colour filter's Dark. */
  scheme: PaletteScheme;
  design: {
    width: number;
    height: number;
    /** Readability floor: below this the stage scrolls instead of shrinking. */
    minScale: number;
    maxScale: number;
    /**
     * The shadow around the card, on screen only. The stage leaves room for
     * it, so the card never pads itself to keep its own shadow from clipping.
     */
    shadow: CardShadow;
  };
  /** Shown beside the print preview, e.g. "A6 portrait — 105 × 148 mm". */
  printSize: string;
  print: TemplatePrint;
  palette: Palette;
  /** The envelope guests open first: which colour plays each of its parts. */
  envelope: EnvelopeColors;
  fonts: TemplateFonts;
  edge: EdgeShape;
  background: TemplateBackground;
  fields: TemplateField[];
}

/** Host-entered content, keyed by `TemplateField.id`. */
export type TemplateValues = Record<string, string>;

/** A simple template file's public surface: the data, and the card that draws it. */
export interface SimpleTemplateModule {
  template: InvitationTemplate;
  Card: (props: { values: TemplateValues }) => React.ReactNode;
}

/** Any template file. `template.kind` says which. */
export type TemplateModule = SimpleTemplateModule | ModularTemplateModule;

export type RsvpStatus = z.infer<typeof rsvpStatusSchema>;

/**
 * What the reply form sends: one status for the whole reply, everyone it
 * answers for, and the note. The same shape the server checks a guest's
 * reply against.
 */
export type RsvpPayload = GuestReplyInput;

/**
 * Sends a guest's reply and answers how it went. The host's previews answer
 * nothing: the reply counts as sent, and nothing is saved.
 */
export type RsvpSubmit = (
  payload: RsvpPayload,
) => Promise<ActionResult<undefined, SaveError>> | void;

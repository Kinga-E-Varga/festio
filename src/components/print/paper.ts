import type { CSSProperties } from "react";
import { fontVars, paletteVars } from "@/modular/vars";
import type { FontPair, ModularPalette } from "@/types/modular";

/*
 * The concertina card's own look, "Classic": centred, in the palette and the
 * font pair, nothing drawn. Its colours are the `--paper-*` below, never a
 * section's; every size is in `em` off the page (`.strip-face`), 37 of them
 * across an A6's 148 mm, so 1em prints at 4 mm (11 pt).
 */

/**
 * What the coloured paper takes its colour from, by the cover
 * (`covers/index.ts`): the page's surface, the second one, the accent, a
 * card's paper (the second surface; on a dark palette the light ink, as the
 * Card covers online), or a card's border (the secondary; on a dark palette
 * the deeper one the Card covers use).
 */
export type PaperGround =
  "surface" | "surface-alt" | "accent" | "card" | "border";

const role = (name: string) => `var(--m-${name})`;
const mix = (a: string, b: string, share: number) =>
  `color-mix(in oklab, ${role(a)}, ${role(b)} ${share}%)`;

/** The palette's own inks, for its own surfaces and for white under a light one. */
const OWN_INKS = {
  ink: role("ink"),
  muted: role("ink-muted"),
  secondary: role("secondary"),
  accent: role("accent"),
};

/** A dark palette's inks on light paper: its own are too light there (`CARD_STAGE`, the same). */
const DEEP_INKS = {
  ink: role("surface-alt"),
  muted: mix("surface-alt", "ink", 30),
  secondary: mix("secondary", "secondary-soft", 50),
  accent: mix("accent", "accent-soft", 50),
};

/** On the accent everything is in its ink, none of it softened: small print there needs all the contrast. */
const ACCENT_INKS = {
  ink: role("accent-ink"),
  muted: role("accent-ink"),
  secondary: role("accent-ink"),
  accent: role("accent-ink"),
};

/** On a card's border everything is in the light colour of the card on it. */
const borderInks = (dark: boolean) => {
  const ink = role(dark ? "ink" : "surface");
  return { ink, muted: ink, secondary: ink, accent: ink };
};

/**
 * The reply's band: the accent. On accent paper a softened light of its ink
 * (Champagne's small line), so it stands apart. On a border's, the ticket's
 * dark strip behind its small line, on white paper too, as the cover keeps it.
 */
function bandOf(ground: PaperGround, dark: boolean) {
  if (ground === "accent") {
    return {
      /* `accent-ink-muted` (`src/modular/vars.ts`), which only the cover carries. */
      fill: mix("accent-ink", "accent", 20),
      ink: role("ink"),
      muted: role("ink"),
    };
  }
  if (ground === "border") {
    const { ink, muted } = borderInks(dark);
    return { fill: role(dark ? "surface-alt" : "ink"), ink, muted };
  }
  if (ground === "card" && dark) {
    return {
      fill: DEEP_INKS.accent,
      ink: role("ink"),
      muted: role("ink"),
    };
  }
  return {
    fill: role("accent"),
    ink: role("accent-ink"),
    muted: role("accent-ink"),
  };
}

function fillOf(ground: PaperGround, dark: boolean) {
  if (ground === "card") return role(dark ? "ink" : "surface-alt");
  if (ground === "border")
    return dark ? DEEP_INKS.secondary : role("secondary");
  return role(ground);
}

/**
 * The paper's colours, on all four pages: the cover's `ground`, or white
 * with the coloured paper off (`tinted`).
 */
export function paperVars(
  palette: ModularPalette,
  fontPair: FontPair,
  tinted: boolean,
  ground: PaperGround,
): CSSProperties {
  const dark = palette.scheme === "dark";
  const light = !tinted || ground === "card";
  const inks =
    tinted && ground === "accent"
      ? ACCENT_INKS
      : tinted && ground === "border"
        ? borderInks(dark)
        : dark && light
          ? DEEP_INKS
          : OWN_INKS;
  const fill = fillOf(ground, dark);
  /* White paper keeps the band; accent paper's turns to the accent the paper lost. */
  const band = bandOf(
    !tinted && ground === "accent" ? "surface" : ground,
    dark,
  );
  return {
    ...paletteVars(palette),
    ...fontVars(fontPair),
    "--paper": tinted ? fill : "#ffffff",
    "--paper-ink": inks.ink,
    "--paper-muted": inks.muted,
    "--paper-secondary": inks.secondary,
    "--paper-accent": inks.accent,
    "--paper-band": band.fill,
    "--paper-band-ink": band.ink,
    "--paper-band-muted": band.muted,
    /* The QR code: always dark on light, which is what phones read best. */
    "--paper-qr": role(dark ? "ink" : "surface"),
    "--paper-qr-ink": role(dark ? "surface" : "ink"),
  } as CSSProperties;
}

const SERIF =
  "font-[family-name:var(--font-secondary)] font-normal text-balance";

/*
 * Four sizes, each clearly a step from the next, on every page after the
 * cover: 2.2 a page's title, 1.7 what leads part of a page (a half's title, the schedule's,
 * the host's text over the locations), 1.3 a name, 0.95 the text under it
 * (the capitals 0.8, which read as large). Nothing sets a size of its own;
 * only the link is out of step, at 1.15, to stand out and fit its half.
 */

/** A page's heading. */
export const PAPER_HEADING = `${SERIF} text-[2.2em] leading-[1.2] tracking-[-0.015em]`;
/** The same on half a page, and over the schedule. */
export const PAPER_HEADING_HALF = `${SERIF} text-[1.7em] leading-[1.2] tracking-[-0.015em]`;
/** A place, a person, something on the schedule. */
export const PAPER_NAME = `${SERIF} text-[1.3em] leading-[1.2]`;
/** A title over its text that grows with the room on the page (`useTitleFit`): a half's title's size when it fits, else a name's. */
export const PAPER_TITLE = `${SERIF} text-[length:var(--title-size,1.3em)] leading-[1.2]`;
export const PAPER_TITLE_LARGE = "1.7em";
/** The small capitals over a name. */
export const PAPER_LABEL =
  "text-[0.8em] leading-[1.5] font-semibold tracking-[0.15em] text-balance uppercase text-(--paper-secondary)";
/** An address, a note. */
export const PAPER_BODY =
  "text-[0.95em] leading-[1.45] whitespace-pre-line text-(--paper-muted)";
/** The host's own words, plain. */
export const PAPER_TEXT =
  "font-[family-name:var(--font-secondary)] text-balance whitespace-pre-line";

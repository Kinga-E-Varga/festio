import type { CSSProperties } from "react";
import type { InvitationDoc } from "@/db/schemas/invitation";
import { DATE_PARTS, isRealDate, pad } from "@/lib/event";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_LOCALE,
  localized,
  type Language,
  type LocalizedText,
} from "@/lib/language";
import type {
  Palette,
  InvitationTemplate,
  TemplateColor,
  TemplateValues,
} from "@/types/invitation";

/** Each palette role's custom property, as the card and RSVP chrome read it. */
const COLOR_VAR: Record<keyof Palette, string> = {
  color1: "--c1",
  color2: "--c2",
  color3: "--c3",
  color4: "--c4",
  color5: "--c5",
  color6: "--c6",
  color7: "--c7",
  color8: "--c8",
  color9: "--c9",
  color10: "--c10",
};

/**
 * A template's palette and fonts reach the DOM as custom properties, so the
 * card and the RSVP chrome both read one source and no colour is written
 * twice. Same reasoning as `repliesBarVars`: the component hands over
 * values, never presentation.
 */
export function templateVars(template: InvitationTemplate): CSSProperties {
  const { palette } = template;
  const roles = Object.keys(COLOR_VAR) as (keyof Palette)[];
  return {
    ...Object.fromEntries(
      roles.map((role) => [COLOR_VAR[role], palette[role]]),
    ),
    ...templateFontVars(template),
  } as CSSProperties;
}

/**
 * The faces on their own. Split out for the print page, which wears the
 * template's fonts but not its colours — spreading the whole of
 * `templateVars` there would leave the template's palette on the page under
 * the print one, ready for the first `var(--c7)` to pick up.
 */
export function templateFontVars(template: InvitationTemplate): CSSProperties {
  const { fonts } = template;
  return {
    "--font-primary": `var(${fonts.primary.cssVar})`,
    "--font-secondary": `var(${fonts.secondary.cssVar})`,
  } as CSSProperties;
}

/**
 * A template colour as a value CSS can take. Roles are read straight off the
 * palette rather than left as `var(--c3)`, because the pages that ask for
 * these — the print page — deliberately do not carry the template's palette:
 * they wear its fonts alone, so a var would resolve against whatever palette
 * that page painted itself from.
 */
function colorValue(
  template: InvitationTemplate,
  color: TemplateColor,
): string {
  return template.palette[color] ?? "transparent";
}

/**
 * The printable's colours, as the vars the printed faces read. Named
 * apart from `--c*` so nothing on the print page can take them for the
 * palette it is otherwise painted from.
 */
export function printVars(template: InvitationTemplate): CSSProperties {
  const { print } = template;
  return {
    "--print-card": colorValue(template, print.background),
    "--print-ink": colorValue(template, print.ink),
    "--print-edge": colorValue(template, print.edge),
  } as CSSProperties;
}

/**
 * What shows behind the card, as a className plus whatever inline style an
 * image background needs. `Invitation` applies this once, on the page
 * wrapper; a template's own `Card` is free to reuse the same field for its
 * own root if it wants the two to match.
 */
export function pageBackground(template: InvitationTemplate): {
  className: string;
  style?: CSSProperties;
} {
  const { background } = template;

  switch (background.kind) {
    case "solid":
      return { className: `bg-[var(${COLOR_VAR[background.color]})]` };
    case "image":
      return {
        className: `bg-repeat bg-center ${background.under ? `bg-[var(${COLOR_VAR[background.under]})]` : ""}`,
        style: {
          backgroundImage: `url(${background.src})`,
          backgroundSize: background.size ?? "auto",
        },
      };
    case "pattern":
      return { className: background.className };
  }
}

/**
 * What an invitation's root wears: the template's palette and fonts as vars,
 * its faces' classes and its page ground. Every guest-facing page and the
 * dashboard's preview start from it, so the look is set in one place.
 * `ground: false` leaves the page ground out, for a card drawn alone (the
 * Overview's picture), where it would show at the card's edges.
 */
export function inviteTheme(
  template: InvitationTemplate,
  { ground = true }: { ground?: boolean } = {},
): {
  className: string;
  style: CSSProperties;
} {
  const page = ground ? pageBackground(template) : null;
  const { primary, secondary } = template.fonts;
  const faces = `invite ${primary.className} ${secondary.className}`;
  return {
    className: page ? `${faces} ${page.className}` : faces,
    style: { ...templateVars(template), ...page?.style },
  };
}

/**
 * The values an invitation's card is drawn from: the host's saved text (a
 * simple card's) for each field the template declares, else that field's fallback, so a card is
 * never blank before a host types. Saved keys the template no longer has are
 * dropped and new fields fall back, so a template edit never breaks a card.
 * The date is always the event's own; the title is never copied in.
 */
export function invitationValues(
  template: InvitationTemplate,
  event: { date: string; language: Language },
  stored: InvitationDoc | null = null,
): TemplateValues {
  /* A modular card holds no simple fields: none of it applies here. */
  const saved = stored?.kind === "simple" ? stored.values : {};
  const values: TemplateValues = { [EVENT_DATE]: event.date };
  for (const field of template.fields) {
    const text = saved[field.id];
    values[field.id] =
      typeof text === "string"
        ? text
        : localized(field.fallback, event.language);
  }
  return values;
}

/**
 * A simple invitation's words when its language changes: each one still the template's
 * sample in `from` takes its sample in `to`; the host's own words (an
 * emptied one too) and the date stay.
 */
export function switchCardLanguage(
  fields: readonly { id: string; fallback: LocalizedText }[],
  values: TemplateValues,
  from: Language,
  to: Language,
): TemplateValues {
  const next = { ...values };
  for (const { id, fallback } of fields) {
    if (values[id] === localized(fallback, from)) {
      next[id] = localized(fallback, to);
    }
  }
  return next;
}

/**
 * A template previewed on its own, before any host has picked it — every
 * field is just its own fallback copy, since there is no event yet to seed
 * title/date/venue from, and no invitation to hold a language either.
 */
export function fallbackValues(
  template: InvitationTemplate,
  language: Language = DEFAULT_LANGUAGE,
): TemplateValues {
  const values: TemplateValues = { [EVENT_DATE]: MOCK_EVENT_DATE };
  for (const field of template.fields) {
    values[field.id] = localized(field.fallback, language);
  }
  return values;
}

/**
 * The event's date, and the one value in `TemplateValues` no template declares
 * and no host edits here: it is set once in the event details and only ever
 * read by the card. What the invitation editor *does* offer is the format it
 * is written in — `dateFormat`, an ordinary field like any other.
 */
export const EVENT_DATE = "date";

/** Stands in until the event-details form exists to supply a real one. */
export const MOCK_EVENT_DATE = "2024-08-24";

/**
 * How the date may be written on a card. App-level, not per template: this is
 * date rendering, not design, and a host moving between templates should not
 * lose the format they picked. `id` is stored in the host's values, so these
 * ids are permanent — rename one and existing invitations fall back.
 */
export interface DateFormatOption {
  id: string;
  /**
   * `locale` is the invitation's own language, not the host's app locale —
   * a date on a card is guest-facing copy like any other.
   */
  render: (date: Date, locale: string) => string;
  /**
   * Languages that never write a date this way. The editor leaves the style
   * out of their list, and an invitation in one of them that has it saved
   * reads as the default instead.
   */
  notIn?: Language[];
}

/** The month as the invitation's language writes it. */
function monthName(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { month: "long" }).format(date);
}

export const DATE_FORMATS: DateFormatOption[] = [
  {
    id: "long",
    render: (date, locale) => date.toLocaleDateString(locale, DATE_PARTS),
  },
  {
    /*
     * Month first is a style the host picks, so it is built rather than
     * asked for: `Intl` writes the parts in whatever order the language
     * prefers, which would collapse this option into `long` outside English.
     * Only the month name itself comes from the language.
     */
    id: "monthFirst",
    render: (date, locale) =>
      `${monthName(date, locale)} ${date.getDate()}, ${date.getFullYear()}`,
    /*
     * English order. Romanian writes the day before the month, and Hungarian
     * already puts the month before the day, after the year.
     */
    notIn: ["ro", "hu"],
  },
  {
    id: "weekday",
    render: (date, locale) =>
      date.toLocaleDateString(locale, { weekday: "long", ...DATE_PARTS }),
  },
  {
    id: "shortWeekday",
    render: (date, locale) =>
      date.toLocaleDateString(locale, { weekday: "short", ...DATE_PARTS }),
  },
  {
    /* Hungarian writes a numeric date year first: 2026. 09. 06. */
    id: "dotted",
    render: (date, locale) =>
      locale === LANGUAGE_LOCALE.hu
        ? `${date.getFullYear()}. ${pad(date.getMonth() + 1)}. ${pad(date.getDate())}.`
        : `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`,
  },
  {
    id: "slashed",
    render: (date) =>
      `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`,
    notIn: ["hu"],
  },
];

/** What a template's `dateFormat` field falls back to. */
export const DEFAULT_DATE_FORMAT = DATE_FORMATS[0].id;

/** The styles an invitation in this language can be written in. */
export function dateFormatsFor(language: Language): DateFormatOption[] {
  return DATE_FORMATS.filter((option) => !option.notIn?.includes(language));
}

/**
 * The event's date as the chosen format writes it. An unknown format id — a
 * value saved before the list changed, or a style the language does not use —
 * reads as the default rather than blanking the card's date line.
 */
export function formatInvitationDate(
  iso: string,
  formatId: string,
  language: Language = DEFAULT_LANGUAGE,
): string {
  if (!iso) return "";
  const date = new Date(`${iso}T00:00`);
  if (!isRealDate(date)) return iso;

  const format =
    dateFormatsFor(language).find((option) => option.id === formatId) ??
    DATE_FORMATS[0];
  return format.render(date, LANGUAGE_LOCALE[language]);
}

/**
 * What the card is actually handed: the host's values with the date already
 * written out in the invitation's own language, so a template just prints
 * `values.date` and never has to know a format or a language was chosen.
 * Applied at render, not at seed, so the card follows the host's choice live
 * while the editor is open.
 */
export function cardValues(
  values: TemplateValues,
  language: Language = DEFAULT_LANGUAGE,
): TemplateValues {
  return {
    ...values,
    [EVENT_DATE]: formatInvitationDate(
      values[EVENT_DATE] ?? "",
      values.dateFormat ?? DEFAULT_DATE_FORMAT,
      language,
    ),
  };
}

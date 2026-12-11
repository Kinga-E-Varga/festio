"use client";

import {
  type CSSProperties,
  memo,
  type ReactNode,
  Suspense,
  useRef,
  useState,
} from "react";
import { Envelope } from "@/components/envelope/Envelope";
import { envelopeGround, paletteEnvelope } from "@/components/envelope/colors";
import { useSealed } from "@/components/envelope/useSealed";
import { Icon } from "@/components/icons";
import { localized, type Language, type LocalizedText } from "@/lib/language";
import { cornerVars } from "@/modular/corners";
import { hasContent } from "@/modular/content";
import {
  bandOf,
  bareGrounds,
  groundRule,
  sectionGrounds,
} from "@/modular/ground";
import { HEADER_ID, MENU_MAX, MENU_RANK, RSVP_ID } from "@/modular/nav";
import { GROUND_FILL, UNDER_HEADER } from "@/modular/styles";
import { fontClasses, modularVars, pageFace } from "@/modular/vars";
import type { Question } from "@/db/schemas/event";
import type { RsvpSubmit } from "@/types/invitation";
import type {
  InvitationBasics,
  MenuLink,
  ModularDesign,
  SectionDefinition,
  SectionValues,
} from "@/types/modular";
import { SectionsDrawer } from "./SectionsDrawer";
import { SectionView } from "./SectionView";

interface ModularInvitationProps {
  design: ModularDesign;
  basics: InvitationBasics;
  language: Language;
  /**
   * In the editor: the envelope is drawn beside the invitation, over its
   * parent (the panel's room too): that parent must be positioned.
   */
  framed?: boolean;
  onRsvp?: RsvpSubmit;
  /** Replies are closed (time, cap) as the page opens: the RSVP section shows so in the form's place. */
  repliesPaused?: boolean;
  /** The host's own reply questions, asked in the RSVP section. Keep the same array while they don't change. */
  questions?: Question[];
  /** The editor in Edit mode: a section's Design and Content buttons. */
  edit?: SectionEdit;
  /**
   * Drawn at its content's height, not a screen's, nothing to scroll; the
   * hero this tall (a CSS length), the cover filling it. The dashboard's
   * picture of it.
   */
  hero?: string;
}

/** The two ways into a section from the preview, each with its name. */
interface SectionEdit {
  design: { label: string; onEdit: (id: string) => void };
  content: { label: string; onEdit: (id: string) => void };
}

/** The values of the sections `definition` reads — on the page or not. */
function relatedValues(
  definition: SectionDefinition,
  design: ModularDesign,
): Partial<Record<string, SectionValues>> {
  return Object.fromEntries(
    (definition.reads ?? []).map((id) => [id, design.values[id] ?? {}]),
  );
}

/** A section's menu link text: its `menuLabel`, else its name; none outside `MENU_RANK`. */
function menuLabel(definition: SectionDefinition): LocalizedText | undefined {
  return MENU_RANK.includes(definition.id)
    ? (definition.menuLabel ?? definition.name)
    : undefined;
}

/**
 * The menu: the most important links of the sections that are on
 * (`MENU_RANK`), at most `MENU_MAX`, listed in page order. A label shared
 * by several sections is one link, to the first of them on the page.
 */
function menuLinks(
  sections: ModularDesign["sections"],
  language: Language,
): MenuLink[] {
  const labelOf = new Map(
    sections.map(({ definition }) => [definition.id, menuLabel(definition)]),
  );
  const picked = new Set<LocalizedText>();
  for (const id of MENU_RANK) {
    const label = labelOf.get(id);
    if (label && picked.size < MENU_MAX) picked.add(label);
  }
  const listed = new Set<LocalizedText>();
  const links: MenuLink[] = [];
  for (const { definition } of sections) {
    const label = menuLabel(definition);
    if (!label || !picked.has(label) || listed.has(label)) continue;
    listed.add(label);
    links.push({ id: definition.id, label: localized(label, language) });
  }
  return links;
}

/**
 * A modular invitation: a sticky bar, the sections stacked full width, each
 * at its own anchor, and the privacy footer. Each section's colour spans the
 * page (its ground's, or an `own` variant's `band`); its content stays in a
 * centred column that stops growing at `INVITE_COLUMN`. Laid out
 * responsively, not scaled like the simple card. Fills its parent: the
 * screen on the guest page, the preview in the editor.
 *
 * Its root is `overflow-clip`, never `hidden`: a hidden box can still be
 * scrolled by an anchor jump (#rsvp), which shifted the whole editor up
 * with no scrollbar to bring it back.
 */
export const ModularInvitation = memo(function ModularInvitation({
  design,
  basics,
  language,
  framed = false,
  onRsvp,
  repliesPaused,
  questions,
  edit,
  hero,
}: ModularInvitationProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sealed, unseal, page, fade, onFade] = useSealed<HTMLDivElement>(
    design.envelope,
  );
  const links = menuLinks(design.sections, language);
  /*
   * The header is a section, but drawn straight in the column rather than
   * in a `<section>` of its own: sticky only holds inside its parent.
   */
  const bar = design.sections.find(
    ({ definition }) => definition.id === HEADER_ID,
  );
  const body = design.sections.filter((choice) => choice !== bar);
  const grounds = sectionGrounds(body);
  /* Where the page paints nothing, so its pattern shows (`bareGrounds`). */
  const bare = bareGrounds(body);
  const columnRef = useRef<HTMLDivElement>(null);
  const vars = {
    ...modularVars(design.palette, design.fontPair),
    ...cornerVars(design.corners),
    /* The header's fill: the second surface once a pattern is on, so the bar stands apart from the dots. */
    "--m-bar": design.pattern ? "var(--m-surface-alt)" : "var(--m-surface)",
    /*
     * A full card's fill (`CARD_FILL`), the same for every one of them,
     * whatever its turn: the plain surface once a pattern is on, so the
     * card is the quiet block the pattern stops at; the second surface
     * without one, where only its colour tells it from the page.
     */
    "--m-card": design.pattern ? "var(--m-surface)" : "var(--m-surface-alt)",
    /* A card's edge where it follows the pattern (`HAIRLINE_FRAME`): the hairline without one, none with one, where the pattern sets the card apart. */
    "--m-card-line": design.pattern ? "transparent" : "var(--m-line)",
    /* A ring in the surface round a shape cut out of a pattern (`SHAPE_CUT`), as the stickers' outline, only with a pattern on. */
    "--m-card-cut": design.pattern ? "4px" : "0px",
    /* A divider inside such a shape (`CUT_DIVIDER`): the ring's surface with a pattern on, the hairline without. */
    "--m-cut-line": design.pattern ? "var(--m-surface)" : "var(--m-line)",
    /* The sticker look (`TEXT_CUT`, `STICKER`): the outline in the surface and 50 more weight, only with a pattern on, so they read over it. */
    "--m-text-cut": design.pattern ? "1" : "0",
  } as CSSProperties;
  const face = pageFace(design.fontPair);

  /*
   * The header and the sections, drawn here and again as the envelope's
   * copies (`copy`): those have no anchors, no edit buttons and no menu.
   */
  function header(copy: boolean) {
    return bar ? (
      <Suspense fallback={<BarSkeleton />}>
        <SectionView
          section={bar.definition}
          variant={bar.variant}
          values={design.values[bar.definition.id] ?? {}}
          related={relatedValues(bar.definition, design)}
          basics={basics}
          language={language}
          ground="surface"
          nav={{
            links,
            menuOpen: copy ? false : menuOpen,
            onOpenMenu: () => setMenuOpen(!copy),
            edit:
              edit && !copy ? (
                <EditButtons
                  edit={edit}
                  id={bar.definition.id}
                  content={hasContent(bar.definition)}
                />
              ) : undefined,
          }}
        />
      </Suspense>
    ) : null;
  }
  function sections(copy: boolean) {
    const views = body.map(({ definition, variant }, index) => {
      const before = body[index - 1];
      const afterSplit = Boolean(
        before?.definition.variants.find(({ id }) => id === before.variant)
          ?.split,
      );
      /* The cover takes up whatever the hero has to spare. */
      const grow = definition.id === COVER_ID;
      const chosen = definition.variants.find(({ id }) => id === variant);
      const rule = groundRule(definition, variant);
      /* A `joined` section after an `own` one is painted in that one's band, whatever its colour. */
      const band =
        rule === "own"
          ? bandOf(definition, variant)
          : rule === "joined" &&
              before &&
              groundRule(before.definition, before.variant) === "own"
            ? bandOf(before.definition, before.variant)
            : undefined;
      /*
       * What the page paints across the section's whole width: an `own`
       * variant's band, nothing behind a bare one (its own drawing or card
       * carries it, so the page's pattern shows round it), else its ground.
       */
      const fill = band
        ? "bg-(--band)"
        : bare[index]
          ? ""
          : GROUND_FILL[grounds[index]];
      return (
        <section
          key={definition.id}
          id={copy ? undefined : definition.id}
          style={
            band || chosen?.card
              ? ({
                  ...(band ? { "--band": `var(--m-${band})` } : {}),
                  /* A full card style's own fill, over the page's (`--m-card`). */
                  ...(chosen?.card
                    ? { "--m-card": `var(--m-${chosen.card})` }
                    : {}),
                } as CSSProperties)
              : undefined
          }
          className={`group/edit relative scroll-mt-bar @5xl:scroll-mt-bar-lg ${fill} ${grow && chosen?.underHeader ? UNDER_HEADER : ""} ${grow ? "flex flex-1 flex-col" : ""}`}
        >
          {/* At the page's edge, not the column's: past 1440px they sit clear of the content. */}
          {edit && !copy ? (
            <EditButtons
              edit={edit}
              id={definition.id}
              content={hasContent(definition)}
              underHeader={chosen?.underHeader}
            />
          ) : null}
          {/* The column: the container the section sizes itself by. A `wide` variant's has no cap. */}
          <div
            className={`@container relative mx-auto w-full ${chosen?.wide ? "" : "max-w-(--invite-column)"} ${grow ? "flex flex-1 flex-col" : ""}`}
          >
            <Suspense fallback={<SectionSkeleton />}>
              <SectionView
                section={definition}
                variant={variant}
                values={design.values[definition.id] ?? {}}
                related={relatedValues(definition, design)}
                basics={basics}
                language={language}
                ground={grounds[index]}
                afterSplit={afterSplit}
                onRsvp={!copy && definition.id === RSVP_ID ? onRsvp : undefined}
                repliesPaused={
                  definition.id === RSVP_ID ? repliesPaused : undefined
                }
                questions={definition.id === RSVP_ID ? questions : undefined}
              />
            </Suspense>
          </div>
        </section>
      );
    });
    /*
     * The hero: the cover, at least the screen less the header
     * (`--spacing-bar`); an `underHeader` cover is pulled up over the bar
     * (`UNDER_HEADER`) and fills that height too, so it still reaches the
     * screen's foot. More when its content needs it. The scroller is the
     * screen; the envelope's copy is given the same height as
     * `--strip-hero` (`Envelope.tsx`).
     */
    const heroEnd = body.findIndex(
      ({ definition }) => !HERO_IDS.includes(definition.id),
    );
    const split = heroEnd === -1 ? body.length : heroEnd;
    /*
     * The pattern runs once under every section, so it never breaks at a
     * seam; every section paints its own ground over it, so the pattern is
     * seen only where one leaves it showing (`bareGrounds`). Here, not
     * on the page, so the envelope's copy (no header) lines up with it. Its
     * own stacking box, for a pattern drawn on a layer behind (Pebbles).
     */
    return (
      <div className={`relative isolate ${design.pattern?.className ?? ""}`}>
        <div
          style={
            hero && !copy ? ({ "--hero": hero } as CSSProperties) : undefined
          }
          className={`flex min-h-(--hero) flex-col ${copy ? "[--hero:var(--strip-hero)]" : hero ? "" : "[--hero:calc(100cqh-var(--spacing-bar))] @5xl:[--hero:calc(100cqh-var(--spacing-bar-lg))]"}`}
        >
          {views.slice(0, split)}
        </div>
        {views.slice(split)}
      </div>
    );
  }
  /* A copy for the envelope, in the page's own vars and fonts, filling the box it is given. */
  const copyOf = (node: ReactNode, className: string) => (
    <div
      style={vars}
      data-scheme={design.palette.scheme}
      className={`${face} @container/page h-full w-full bg-[var(--m-surface)] ${className}`}
    >
      {node}
    </div>
  );
  /*
   * In the editor the envelope covers the editor's whole area, the panel's
   * room too, and draws no ground of its own: the editor's shows through.
   * The page stays hidden under it while its copies come out of the
   * envelope (`strip.ts`), and takes over once they are in place; with
   * reduced motion it fades in instead.
   */
  const hidden = framed && sealed && fade === null;
  const envelope = sealed ? (
    <Envelope
      colors={paletteEnvelope(design.palette)}
      ground={
        framed
          ? { className: fontClasses(design.fontPair) }
          : {
              className: "bg-(--env-ground)",
              style: envelopeGround(design.palette),
            }
      }
      fontKey={design.fontPair.id}
      strip={{
        body: copyOf(sections(true), "overflow-hidden"),
        header: copyOf(header(true), ""),
        column: columnRef,
      }}
      onFade={onFade}
      onOpened={unseal}
    />
  ) : null;

  const column = (
    <div
      style={{ ...vars, "--reveal": `${fade ?? 0}ms` } as CSSProperties}
      data-scheme={design.palette.scheme}
      className={`${face} relative flex h-full flex-col overflow-clip bg-[var(--m-surface)] ${hidden ? "opacity-0" : "transition-opacity duration-(--reveal)"}`}
    >
      {/* While the drawer or the envelope covers the page, everything under it is out of the tab order. */}
      <div
        ref={page}
        tabIndex={-1}
        inert={menuOpen || sealed}
        className="flex min-h-0 flex-1 flex-col outline-none"
      >
        {/* The page scrolls in here, not the window, so the header stays put. */}
        {/* A size container, so the hero can read its height (`cqh`), named `screen` for `cover-side`; given its hero, neither. */}
        <div
          className={
            hero
              ? undefined
              : "invite-scroll min-h-0 flex-1 overflow-y-auto scroll-smooth [container:screen/size]"
          }
        >
          {/*
           * The page's whole width: the container the header sizes itself
           * by, named so a section can still tell the page is wider than
           * its column.
           */}
          <div
            ref={columnRef}
            className="@container/page bg-[var(--m-surface)]"
          >
            {header(false)}
            {sections(false)}
          </div>
        </div>
      </div>

      {framed ? null : envelope}

      <SectionsDrawer
        open={menuOpen}
        links={links}
        onClose={() => setMenuOpen(false)}
      />
    </div>
  );

  return framed ? (
    <>
      {column}
      {envelope}
    </>
  ) : (
    column
  );
});

/**
 * The editor's two buttons on a section, top right: its Design (a brush)
 * and its Content (a T), each in the invitation's ink with a shadow all
 * round, its name as label and tooltip; hovered, the fill a little
 * see-through, the icon still solid. Only they open anything; the section itself stays the page.
 * They show on a hovered section, or one the keyboard reaches them in; hidden,
 * they are see-through and let clicks pass. Tailwind's hover only applies
 * where the device can hover, so a touch screen never shows them. Under the
 * sticky header, never over it; the header's own sit inside it, over Reply.
 */
function EditButtons({
  edit,
  id,
  content,
  underHeader = false,
}: {
  edit: SectionEdit;
  id: string;
  /** Left out for a section with nothing to edit, like the footer. */
  content: boolean;
  /** The section is pulled up under the bar (`UNDER_HEADER`), so its buttons start the bar's height further down, clear of it. */
  underHeader?: boolean;
}) {
  return (
    <div
      className={`pointer-events-none absolute top-3 right-3 z-10 flex gap-2 ${underHeader ? "mt-bar @5xl:mt-bar-lg" : ""}`}
    >
      <EditButton
        label={edit.design.label}
        icon="brush"
        onClick={() => edit.design.onEdit(id)}
      />
      {content ? (
        <EditButton
          label={edit.content.label}
          icon="fonts"
          onClick={() => edit.content.onEdit(id)}
        />
      ) : null}
    </div>
  );
}

function EditButton({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: "brush" | "fonts";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="pointer-events-none grid size-btn cursor-pointer place-items-center rounded-ui bg-[var(--m-ink)] text-[color:var(--m-surface)] opacity-0 shadow-[0_1px_5px_rgb(0_0_0/0.3)] transition-[opacity,background-color] hover:bg-[var(--m-ink)]/80 group-hover/edit:pointer-events-auto group-hover/edit:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-500"
    >
      <Icon name={icon} className="size-5" strokeWidth={1.8} />
    </button>
  );
}

/** The sections the hero holds: the cover, which takes its spare height. */
const COVER_ID = "cover";
const HERO_IDS = [COVER_ID];

/** Stands in while the bar's variant loads, at the bar's own height. */
function BarSkeleton() {
  return (
    <div aria-hidden="true" className="h-bar bg-(--m-bar) @5xl:h-bar-lg" />
  );
}

/** Stands in while a variant's file loads. */
function SectionSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-[480px] animate-pulse bg-[var(--m-surface-alt)]"
    />
  );
}

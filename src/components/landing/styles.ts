import { NAV_ITEM } from "@/components/dashboard/NavLink";

/**
 * A word in the landing bar (its links, Sign in, Dashboard): the bar's link
 * box in spaced capitals, a step smaller, after Mori.
 */
export const BAR_CAPS =
  "inline-flex h-8 items-center bar-caps px-3 transition-colors";

/**
 * The hero's two actions: wide pills in spaced capitals, on the light ground.
 * Their words are the bar's (`bar-caps`); their line 1.5px, the clear bar's
 * account circle's (only the outline one, Learn more, shows it). Their
 * size is measured in the big logo's height (`--hero-logo`) like the rest of
 * the hero: under half a logo tall (40px to 56px), their sides with it, so
 * on a phone they stay small beside the logo.
 */
const HERO_ACTION =
  "inline-flex h-(--hero-button) items-center justify-center rounded-full border-[1.5px] px-[clamp(16px,calc(var(--hero-logo)*0.27),32px)] bar-caps transition-colors";

/** Filled in `primary-800`, its words the page's ground; the cart dot's pink (`accent-700`) on hover. */
const HERO_FILL =
  "border-primary-800 bg-primary-800 text-neutral-125 hover:border-accent-700 hover:bg-accent-700";

/** Create event. */
export const HERO_BUTTON = `${HERO_ACTION} ${HERO_FILL}`;

/**
 * Learn more beside it: an outline in `primary-800`, the cart dot's pink
 * (`accent-700`) on hover, with a down arrow that nudges down on hover (`group`).
 */
export const HERO_LINK = `group ${HERO_ACTION} gap-2 border-primary-800 text-primary-800 hover:border-accent-700 hover:text-accent-700`;

/**
 * Two actions side by side, both as wide as the wider (the hero's);
 * stacked below `sm` (640px), where two may not fit (Romanian's
 * are long). The hero's room counts the second row (`--hero-actions`).
 */
export const ACTION_PAIR = "grid gap-3 sm:auto-cols-fr sm:grid-flow-col";

/**
 * A landing section's title: a section's room above it (`pt-section`); what
 * it heads starts a little closer under it (`mt-under-title`). Every section
 * ends in one (`pb-section`), so a title stands twice that from the section before.
 */
export const SECTION_TITLE = "pt-section text-center landing-title";

/**
 * The first section's title, About Festio's: two sections' room under the
 * wolves, less the room the hero already leaves under them (`--hero-foot`);
 * its steps start under it at `mt-under-title`.
 */
export const FIRST_TITLE =
  "pt-[max(0px,calc(var(--spacing-section)*2-var(--hero-foot)))] text-center landing-title";

/** A line of About Festio's list: its name and its toggle in a row, the whole row the button. */
export const ABOUT_LINE =
  "group/line flex w-full cursor-pointer items-baseline gap-6 py-[clamp(40px,4vw,48px)] text-left transition-colors duration-400 ease-reveal focus-visible:outline focus-visible:outline-offset-[6px] focus-visible:outline-primary-800";

/** What a line opens to: there at once, no growing, so nothing under it slides. */
export const ABOUT_MORE = "hidden group-data-open:block";

/** The opened line's one sentence and its thing, side by side where they fit (the sentence at the top, right under the name), the thing under it where not. */
export const ABOUT_INNER =
  "flex flex-wrap items-start justify-between gap-x-[clamp(32px,6vw,90px)] gap-y-8 pt-1 pb-[clamp(30px,3.5vw,44px)]";

/** A thing that lies on the page like paper: the question, the printed plan. */
export const ABOUT_PAPER =
  "rounded-ui border border-neutral-300 bg-neutral-50 shadow-lift";

/** A template in the Templates carousel at the front, full size (`TemplatesSection`); the others smaller (`CAROUSEL_SLIDE`). */
export const TEMPLATE_WIDTH = 310;

/** The carousel's row of templates, moved by `translateX`; it glides unless `data-glide` is off (the jump back, a drag). */
export const CAROUSEL_TRACK =
  "flex w-max gap-7 will-change-transform data-glide:transition-transform data-glide:duration-700 data-glide:ease-reveal motion-reduce:transition-none";

/**
 * One template's place in the row, smaller the further it is from the front
 * (`data-away`, 0 in front to 3 and beyond): `--s` 1, 0.8, 0.64, 0.52. The
 * place itself takes that width (of `--template`, the front's, set on the
 * row), so the gap between two templates is the row's 28px however small
 * they are; it grows step by step as it comes to the middle. `--lift`, how
 * high it is lifted off the page (1, 0.7, 0.5, 0.3), is the card's
 * (`CAROUSEL_CARD`). The carousel reads `--s` to place the front.
 */
export const CAROUSEL_SLIDE =
  "flex shrink-0 justify-center w-[calc(var(--template)*var(--s))] [--lift:0.3] [--s:0.52] data-[away=0]:[--lift:1] data-[away=0]:[--s:1] data-[away=1]:[--lift:0.7] data-[away=1]:[--s:0.8] data-[away=2]:[--lift:0.5] data-[away=2]:[--s:0.64] in-data-glide:transition-[width] in-data-glide:duration-700 in-data-glide:ease-reveal motion-reduce:transition-none";

/** The template in it, full size and shrunk to its place (`--s`), lying on the page like About Festio's pictures (`shadow-lift`). */
export const CAROUSEL_CARD =
  "block shrink-0 scale-(--s) rounded-ui shadow-lift in-data-glide:transition-[scale,box-shadow] in-data-glide:duration-700 in-data-glide:ease-reveal motion-reduce:transition-none";

/** The carousel's arrows: the arrow alone, no circle, in a 44px place to press; pink on hover. */
export const CAROUSEL_ARROW =
  "grid size-11 cursor-pointer place-items-center rounded-full text-primary-800 transition-colors hover:text-accent-700";

/** A dot per template, the front one's long. */
export const CAROUSEL_DOT =
  "h-[7px] w-[7px] cursor-pointer rounded-full bg-primary-800/25 transition-[width,background-color] duration-300 hover:bg-accent-700 aria-[current=true]:w-5 aria-[current=true]:bg-primary-800";

/**
 * About Festio's steps, under its title (`FIRST_TITLE`): the room between a
 * row's halves (`--step-gap`) set here, so a trail (`STEP_TRAIL`) can find
 * each half's centre. Below `lg` one step at a time, the screen's width,
 * swiped sideways and snapping into place (`StepSwipe`); no scrollbar, the
 * Templates carousel's arrows and dots under it say where you are.
 */
export const STEPS =
  "mt-under-title [--step-gap:clamp(32px,6vw,90px)] max-lg:relative max-lg:-mx-6 max-lg:flex max-lg:snap-x max-lg:snap-mandatory max-lg:overflow-x-auto max-lg:[scrollbar-width:none]";

/** A step: below `lg` a slide the screen's width, at the page's side room; from `lg` a plain row. */
export const STEP =
  "max-lg:w-full max-lg:flex-none max-lg:snap-center max-lg:px-6";

/** A step's number and name side by side, the number big. */
export const STEP_HEAD = "flex items-baseline gap-3";

/**
 * A step's words and picture: side by side from `lg`, the picture swapping
 * sides row by row (`AboutFestio`); in a slide the picture on top.
 */
export const STEP_ROW =
  "grid items-center gap-x-(--step-gap) gap-y-10 lg:grid-cols-2";

/**
 * The trail between two steps from `lg`: from the centre of one half to the
 * centre of the other, a quarter of the row (less its gap) in from each side;
 * its height the room between the steps. None between the slides.
 */
export const STEP_TRAIL =
  "mx-[calc((100%-var(--step-gap))/4)] my-4 h-[clamp(64px,7vw,96px)] max-lg:hidden";

/** The trail's line: the pink, dashed. */
export const STEP_TRAIL_LINE =
  "fill-none stroke-accent-700 stroke-[1.4] [stroke-dasharray:5_7]";

/** A step's words: its number, name and line, kept to a reading width. */
export const STEP_WORDS = "max-w-[26rem] lg:justify-self-center";

/**
 * A step's picture: a box of one size on every screen (`StepPicture`), up to
 * 420px wide and a fluid height, so every step's picture fills the same
 * room; in a slide on top, as far over the words as the Templates carousel
 * under See all templates (40px, `STEP_ROW`'s gap).
 */
export const STEP_PICTURE =
  "relative mx-auto h-[clamp(250px,26vw,320px)] w-full max-w-[420px] max-lg:order-first";

/**
 * The picture itself: at its own size (`w-max`), centred, its shadow's
 * reach over the foot of the box (`--fit-foot`), scaled from there
 * to fill it, shadow included (`--fit`, `StepPicture`).
 */
export const STEP_THING =
  "absolute bottom-(--fit-foot) left-1/2 w-max origin-bottom -translate-x-1/2 scale-(--fit)";

/** A step's number, 01 to 07: the serif, in the gold, big beside the name. */
export const STEP_NUMBER =
  "block font-serif text-[30px] leading-none text-secondary-400";

/** A quiet link with an arrow (`MoreLink`): About Festio's Learn more, Packages' Browse. The bar's words in `primary-800`, the pink on hover, its arrow nudging right (`group`). */
export const MORE_LINK =
  "group inline-flex items-center gap-1.5 bar-caps text-primary-800 transition-colors hover:text-accent-700";

/**
 * Packages' three columns (`PackagesSection`), from `lg` only (below it, a
 * table, `PackagesTable`), a rule between them. Each column a subgrid over
 * the same rows (its head, its seven list rows, its link), so a row stands
 * level across the three, however its words wrap.
 */
export const PACKAGES_GRID = "mt-under-title hidden lg:grid lg:grid-cols-3";

/** One package: its head, list and link on the grid's shared rows, a rule beside it. */
export const PACKAGE =
  "row-span-9 grid grid-rows-subgrid border-primary-800/25 px-[clamp(20px,3vw,44px)] not-first:border-l first:pl-0 last:pr-0";

/** Its list: seven of the grid's rows; a package with fewer leaves the rest empty, so the next one's rows stay level. */
export const PACKAGE_LIST = "row-span-7 mt-7 grid grid-rows-subgrid";

/**
 * A row's mark: the flower alone out of Festio's icon (`festio-flower.svg`,
 * the petals and their centre of `festio-icon-monochrome.svg`), 14px in the
 * gold, centred on the row's first line (14px words at 1.75).
 */
export const PACKAGE_MARK =
  "mt-[5px] block size-3.5 shrink-0 bg-secondary-400 mask-[url(/festio-flower.svg)] mask-contain mask-center mask-no-repeat";

/** A row of it: a mark, then the words; a fine rule over each and under the last. */
export const PACKAGE_ROW =
  "flex items-start gap-3 border-t border-primary-800/12 py-2 last:border-b landing-text";

/**
 * The phone menu: the bar's green, sliding out from the screen's left edge,
 * `--spacing-menu-drop` under the bar and as far over the screen's foot, its
 * words scrolling in it when they need more; as wide as its words, never the
 * whole phone. `shadow-menu` keeps its gold the real one on the clear home bar.
 */
export const PHONE_NAV =
  "absolute top-[calc(100%+var(--spacing-menu-drop))] left-0 z-10 h-[calc(100dvh-var(--spacing-topbar)-2*var(--spacing-menu-drop))] w-max max-w-[calc(100vw-3rem)] min-w-60 overflow-y-auto rounded-r-ui bg-primary-900 py-5 pr-8 pl-6 shadow-menu outline-none transition-[translate,visibility] duration-300 ease-out motion-reduce:transition-none sm:pl-8";

/**
 * A page in it: the cart and account boxes' title style (`card-face`), like
 * the bar's words: gold, the page ground's cream on hover and for the page
 * shown (Invitations' group: `data-current`).
 */
export const PHONE_NAV_PAGE =
  "block py-2 card-face text-secondary-400 transition-colors hover:text-neutral-125 aria-[current=page]:text-neutral-125 data-current:text-neutral-125";

/** One of Invitations' links under it: a row of the account menu's (`NAV_ITEM`), no icon; gold, on hover cream on a gold tint. */
export const PHONE_NAV_KIND = `${NAV_ITEM} text-secondary-400 hover:bg-secondary-400/20 hover:text-neutral-125`;

/**
 * Invitations' list: a box of the bar's green floating `--spacing-menu-drop`
 * under the Invitations word, so it stands on its own on the clear home bar too.
 * `shadow-menu` keeps its gold the real one there (`globals.css`).
 */
export const BAR_DROP =
  "w-max min-w-52 rounded-ui bg-primary-900 py-2 shadow-menu";

/**
 * A row of it: the phone menu's Invitations links' words (`nav-text`), in the page
 * ground's cream, fainter on hover (60%). Its words start in line with
 * Invitations': 20px in, the list hung 8px left of its link (12px in, `BAR_CAPS`).
 */
export const BAR_DROP_ROW =
  "block px-5 py-2.5 nav-text text-neutral-125 transition-colors hover:text-neutral-125/60 focus-visible:text-neutral-125/60";

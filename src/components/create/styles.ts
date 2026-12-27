import { BUTTON } from "@/components/dashboard/styles";
import { BAR_ICON_BUTTON } from "@/components/dashboard/styles";

/**
 * Use this template, in the dark top bar: the gold of the logo and the account
 * circle, fully rounded like the bar's Back (`!` beats `BUTTON`'s `rounded-ui`).
 */
export const BAR_BUTTON = `${BUTTON} rounded-full! border-secondary-400 bg-secondary-400 text-neutral-950 hover:border-neutral-125 hover:bg-neutral-125`;

/**
 * The template page's back: the bar's gold arrow and the word Back, at every
 * width, in the header links' capitals (`bar-caps`), one rounded link.
 */
export const BACK_LINK = `inline-flex h-8 items-center gap-1.5 rounded-full bar-caps text-secondary-400 transition-colors hover:text-neutral-125 pr-3.5 pl-1.5`;

/**
 * The template's name, alone in the middle of the bar. From `md` up, and
 * kept short enough never to reach the back arrow or the switch and Use
 * this template on the right.
 */
export const TEMPLATE_NAME =
  "absolute top-1/2 left-1/2 -translate-1/2 truncate logo-face whitespace-nowrap text-secondary-400 max-md:hidden md:max-w-72 lg:max-w-[28rem]";

/**
 * The phone / desktop switch, beside Use this template: two icons like
 * every icon of the bar (`BAR_ICON_BUTTON`, the back arrow's), the shown
 * one in cream (`aria-pressed`), the bar's hover colour.
 */
export const VIEW_SWITCH = "flex gap-1";
export const VIEW_OPTION = `${BAR_ICON_BUTTON} cursor-pointer aria-pressed:text-neutral-125`;

/**
 * The invitation's frame under the bar: the whole space, or, from `sm` up
 * in the phone view, a phone drawn around a 390 × 844 screen (shorter when
 * the window is), centred on the page. Below `sm` the window is a phone
 * already: always the whole space. A phone's own round corners, not
 * `rounded-ui`: it is a drawing of a device, not one of the app's boxes.
 */
export const PREVIEW_FRAME = {
  desktop: { body: "h-full w-full", screen: "h-full w-full" },
  phone: {
    /* The body: a dark bezel 12px round the screen, a lighter rim. */
    body: "relative h-full w-full sm:box-content sm:h-[844px] sm:max-h-[calc(100%-3rem-24px)] sm:w-[390px] sm:rounded-[56px] sm:bg-neutral-950 sm:p-3 sm:shadow-drawer sm:ring-2 sm:ring-neutral-800",
    screen: "h-full w-full sm:rounded-[44px]",
  },
} as const;

/** The phone's camera pill, over the top of its screen. */
export const PHONE_ISLAND =
  "absolute top-6 left-1/2 h-7 w-28 -translate-x-1/2 rounded-full bg-neutral-950 max-sm:hidden";

/** The phone's side buttons: volume on the left, power on the right. */
export const PHONE_BUTTONS = {
  volume:
    "absolute top-36 -left-1 h-16 w-1 rounded-l-sm bg-neutral-800 max-sm:hidden",
  power:
    "absolute top-44 -right-1 h-20 w-1 rounded-r-sm bg-neutral-800 max-sm:hidden",
} as const;

/** Create's steps, one under another. */
export const STEP_LIST = "flex flex-col gap-3";

/**
 * A step's mark before its title, in the title's face: its number, or a tick
 * once done. A fixed width, so every title starts at one line, and the step's
 * fields under it (`pl-7`).
 */
export const STEP_MARK = "flex h-[1.2em] w-7 shrink-0 items-center card-face";

/** The mark's colour: the tick green, the number its title's. */
export const STEP_MARK_TONE = {
  done: "text-primary-700",
  open: "text-neutral-950",
  later: "text-neutral-700",
} as const;

/** A step's box fading between done, open and still to come, as its fields roll. */
export const STEP_FADE =
  "transition-[background-color,border-color,opacity] duration-300 ease-out";

/** A step still to come: the box greyed. */
export const STEP_LATER =
  "rounded-ui border border-neutral-200 bg-neutral-100 opacity-75";

/** A step's fields, one under another, then its buttons. */
export const STEP_FORM = "flex flex-col gap-5";

/** A step's buttons, at its foot. */
export const STEP_ACTIONS = "flex flex-wrap items-center gap-2";

/** Two buttons at a step's foot, both as wide as the wider one: one over the other on a phone, side by side from `sm`. */
export const PAIR_ACTIONS =
  "inline-grid w-fit grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr]";

/**
 * The summary: on a phone one column (the name and package, the picture,
 * what the package includes); from `sm` the picture on the left and the
 * words beside it, what it includes right under the package.
 */
export const SUMMARY_GRID =
  "grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-4 sm:gap-y-2";

/** Step 2's packages before a template is picked: one under another on a phone, three across from `sm`. */
export const PACKAGE_GRID = "grid gap-2 sm:grid-cols-3";

/** One package in that grid: its tag, its price, what it adds. */
export const PACKAGE_CARD =
  "flex flex-col gap-1.5 rounded-ui border border-neutral-300 bg-neutral-50 p-3";

/** Checkout's Terms box: the main points, then the tick under a rule. */
export const TERMS_PANEL =
  "flex flex-col gap-3 rounded-ui border border-neutral-300 bg-neutral-100 p-4";
/** One main point: its icon, then its words. */
export const TERMS_POINT = "flex items-start gap-2.5 meta-text";

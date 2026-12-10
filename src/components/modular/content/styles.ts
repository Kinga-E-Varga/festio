/**
 * The small round × in a picker's top-right corner (a colour, a photo):
 * a wider tap area around it, danger on hover.
 */
export const REMOVE_CORNER =
  "absolute -top-1 -right-1 grid size-5 cursor-pointer place-items-center rounded-full border border-neutral-400 bg-neutral-50 text-neutral-800 transition-colors before:absolute before:-inset-2 before:content-[''] hover:border-danger-600 hover:bg-danger-600 hover:text-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-500";

/** One of the host's photos in "Your photos": the field's photo outlined. */
export const PHOTO_CHOICE =
  "relative block h-10 w-15 cursor-pointer overflow-hidden rounded-ui border border-neutral-400 bg-neutral-300 transition-colors hover:border-neutral-600 aria-pressed:outline-2 aria-pressed:outline-offset-1 aria-pressed:outline-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-500";

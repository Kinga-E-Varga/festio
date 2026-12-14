import { SUMMARY_SURFACE } from "@/components/dashboard/event-editor/SummarySwitch";
import { BOX_GAP } from "@/components/editor/styles";

/**
 * The Design tab's own summary box: the event editor's row, shorter, as the
 * side panel is a tighter place than the event page, and square like the
 * section cards.
 */
export const DESIGN_BOX = `${SUMMARY_SURFACE} min-h-[45px] rounded-none! py-2 pl-3!`;

/**
 * The box as one button that opens what is under it (template, palette,
 * pattern).
 */
export const DESIGN_BOX_BUTTON = `${DESIGN_BOX} group flex w-full cursor-pointer items-center ${BOX_GAP} text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-500`;

"use client";

import { useTranslations } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import { STRIP_ICON } from "@/components/dashboard/styles";
import { Toast, type ToastTone } from "@/components/dashboard/Toast";
import { Icon } from "@/components/icons";
import { useRouter } from "@/i18n/navigation";
import { useLeaveFestio } from "@/lib/history";
import type { IconName } from "@/types/dashboard";

/** The editor's main action. The editors save; the print page exports, with a quiet Save beside it while the event takes saves. */
export type EditorAction =
  | {
      kind: "save";
      /** Unsaved changes; Save is off without them. */
      dirty: boolean;
      onSave: () => void;
      /** In place of "Save": a draft's Continue. */
      label?: string;
    }
  | {
      kind: "export";
      onExport: () => void;
      /** The file is being made: the button waits. */
      busy: boolean;
      save?: { dirty: boolean; onSave: () => void };
    };

/** One of the side panel's views, as a button on the strip. */
export interface StripView<Id extends string = string> {
  id: Id;
  label: string;
  icon: IconName;
  /** Short letters in the circle in place of the icon: the invitation's language (EN). */
  text?: string;
}

/** The side panel the strip's views open (`SidePanel`). */
export const EDITOR_PANEL_ID = "editor-panel";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-500";

/** The strip's icon and circle, a step smaller while it is the 56px top bar. */
const ITEM_ICON = { ...STRIP_ICON, className: "size-5 invite:size-[22px]" };
const ITEM_CIRCLE = "size-8 invite:size-btn";

/** A strip button: its icon over its label. */
const STRIP_ITEM = `group flex w-16 flex-col items-center gap-0.5 rounded-ui text-neutral-900 hover:text-neutral-950 aria-expanded:text-neutral-950 ${FOCUS}`;
/**
 * The icon's circle, the dashboard strip's (`BAR_ICON`): tinted on hover,
 * gold while its view is open. Only the icon, never the label.
 */
const STRIP_CIRCLE = `grid ${ITEM_CIRCLE} place-items-center rounded-full transition-colors group-hover:bg-secondary-400/30 group-aria-expanded:bg-secondary-400`;
/** The strip's rule above Quit, as wide as its circle, as on the dashboard's strip; none in the top bar. */
const DIVIDER = "hidden w-btn border-t border-neutral-300 invite:block";
const STRIP_LABEL = "text-[11px] leading-tight font-medium";

interface StripButtonProps extends ComponentProps<"button"> {
  icon: IconName;
  label: string;
  /** Letters in the circle in place of the icon. */
  text?: string;
}

/** A strip button: its icon in its circle over its label. The panel's views, print's Save, and the preview's Finalize. */
export function StripButton({
  icon,
  label,
  text,
  className = "",
  ...button
}: StripButtonProps) {
  return (
    <button type="button" {...button} className={`${STRIP_ITEM} ${className}`}>
      <span className={STRIP_CIRCLE}>
        {text ? (
          <span className="item-face">{text}</span>
        ) : (
          <Icon name={icon} {...ITEM_ICON} />
        )}
      </span>
      <span className={STRIP_LABEL}>{label}</span>
    </button>
  );
}

interface EditorStripProps<Id extends string> {
  views: readonly StripView<Id>[];
  view: Id;
  open: boolean;
  onView: (id: Id) => void;
  onClose: () => void;
  action: EditorAction;
  backTo?: string;
  /** What Quit says, where it goes elsewhere than out of the editor: a draft's goes to the gallery. */
  backLabel?: string;
}

/**
 * The editor's strip down the right edge, built like the dashboard's
 * right-hand strip but labelled, as hosts meet it rarely: Save (faded while
 * there is nothing to save) or Export on top (print's Save under it), then the panel's views (each
 * opens the panel on it, the open one closes it), one column with one gap,
 * and Quit at the foot under a short rule, its icon alone, as the
 * dashboard strip's Quit dashboard. Where the panel covers the
 * page (below `--breakpoint-invite`) it turns into a bar across the top, the
 * panel opening under it: Quit at the left edge, Save at the right, always in the same place, the views spread evenly between. Not along the bottom, where the simple
 * invitation's own reply bar sits. Festio's own chrome, never the
 * invitation's. Level with the side panel (z-50) and after it, so Quit's tip
 * lies over the open panel, not under it.
 */
function EditorStrip<Id extends string>({
  views,
  view,
  open,
  onView,
  onClose,
  action,
  backTo,
  backLabel,
}: EditorStripProps<Id>) {
  const t = useTranslations("HostEditor");
  const router = useRouter();
  const leave = useLeaveFestio("/dashboard");
  /* An event's editor goes to that event's Overview; the template preview, back where the host came from. */
  const quit = backTo ? () => router.push(backTo) : leave;
  const save = action.kind === "save";
  const busy = !save && action.busy;
  const label = busy
    ? t("exporting")
    : (save && action.label) || t(action.kind);
  const quitLabel = backLabel ?? t("quit");

  return (
    <div className="relative z-50 flex shrink-0 items-center border-neutral-300 bg-neutral-125 font-sans max-invite:order-first max-invite:h-topbar max-invite:justify-between max-invite:border-b max-invite:px-2 invite:h-full invite:w-strip invite:flex-col invite:border-l invite:pt-chrome-top invite:pb-chrome-top">
      {/* No box of its own in the top bar: its buttons and Quit spread as one row. */}
      <div className="contents invite:flex invite:flex-col invite:items-center invite:gap-5">
        {views.map((each) => {
          const current = open && view === each.id;
          return (
            <StripButton
              key={each.id}
              icon={each.icon}
              text={each.text}
              label={each.label}
              aria-controls={EDITOR_PANEL_ID}
              aria-expanded={current}
              onClick={() => (current ? onClose() : onView(each.id))}
            />
          );
        })}
        {action.kind === "export" && action.save ? (
          <StripButton
            icon="check"
            label={t("save")}
            disabled={!action.save.dirty}
            onClick={action.save.onSave}
            className="disabled:pointer-events-none disabled:opacity-40 invite:-order-1"
          />
        ) : null}
        <button
          type="button"
          disabled={busy || (save && !action.dirty)}
          onClick={save ? action.onSave : action.onExport}
          className={`group flex w-16 flex-col items-center gap-0.5 text-neutral-900 disabled:cursor-not-allowed invite:order-first ${FOCUS}`}
        >
          <span
            className={`grid ${ITEM_CIRCLE} place-items-center rounded-full bg-accent-800 text-neutral-50 transition-colors group-hover:bg-accent-900 group-disabled:bg-accent-800 group-disabled:opacity-40`}
          >
            <Icon
              name={save ? "check" : "download"}
              className="size-5"
              strokeWidth={2}
            />
          </span>
          <span className={`${STRIP_LABEL} group-disabled:opacity-40`}>
            {label}
          </span>
        </button>
      </div>

      <div className="hidden flex-1 invite:block" />

      <div className="flex flex-col items-center max-invite:order-first">
        {/*
         * Its circle where the dashboard strip's Quit dashboard sits: 12px
         * under the rule, no label, but its name in a tip on hover, as there.
         * As wide as its circle there, so the tip starts beside it. In the
         * top bar, at the window's left edge, no tip but its label under it
         * like the other buttons, on one line.
         */}
        <div className={`mb-3 ${DIVIDER}`} />
        <button
          type="button"
          data-leaves
          onClick={quit}
          aria-label={quitLabel}
          data-tip={quitLabel}
          className={`${STRIP_ITEM} max-invite:w-auto max-invite:min-w-16 max-invite:px-1 invite:w-auto invite:icon-tip`}
        >
          <span className={STRIP_CIRCLE}>
            <Icon name="quit" {...ITEM_ICON} />
          </span>
          <span
            aria-hidden="true"
            className={`${STRIP_LABEL} whitespace-nowrap invite:hidden`}
          >
            {quitLabel}
          </span>
        </button>
      </div>
    </div>
  );
}

interface EditorFrameProps<Id extends string> extends EditorStripProps<Id> {
  toast: { message: string | null; tone: ToastTone };
  children: ReactNode;
}

/**
 * The editors' page: whatever the editor shows, filling the screen, with the
 * strip at its right edge and the side panel opening beside it (below the
 * breakpoint, the strip as a top bar and the panel under it), and its
 * toasts. Shared by the simple and the modular editor and the print page.
 */
export function EditorFrame<Id extends string>({
  toast,
  children,
  ...strip
}: EditorFrameProps<Id>) {
  return (
    <>
      <div className="flex h-dvh flex-col invite:flex-row">
        {/*
         * Clipped at the strip, so the closed panel parked past the page's
         * edge stays out of sight rather than lying over the strip.
         */}
        <div className="min-h-0 min-w-0 flex-1 overflow-clip">{children}</div>
        <EditorStrip {...strip} />
      </div>
      <Toast message={toast.message} tone={toast.tone} />
    </>
  );
}

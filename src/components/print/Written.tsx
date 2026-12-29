import type { PrintSettings } from "@/types/print";
import type { WayIn } from "./card-page";
import { PrintedQr } from "./PrintedQr";

/**
 * The face the host writes: their two lines above, and the way to the page —
 * code and address — along the foot. Every size is in `em` off the face's own
 * font size, so a face reads at the same proportions on a flat card, on a
 * folded one, and at any width.
 *
 * Two groups rather than one centred column: the foot is placed against the
 * bottom edge, and the host's lines take whatever is left and centre
 * themselves in that, so they stay in the middle of the space they can see
 * rather than in the middle of the paper.
 */
export function Written({
  settings,
  link,
  qr,
  passwordLine,
}: WayIn & { settings: PrintSettings }) {
  return (
    <span className="flex h-full flex-col px-[2.5em] py-[1.8em] text-center">
      <span className="flex flex-1 flex-col items-center justify-center gap-[1.1em]">
        <span className="font-[family-name:var(--font-primary)] text-[1.5em] leading-[1.3] text-balance">
          {settings.headline}
        </span>
        <span className="text-[1em] leading-[1.5] text-balance">
          {settings.note}
        </span>
      </span>

      <span className="flex flex-col items-center gap-[0.7em]">
        {/* 21 mm on an A6 card, the smallest it prints, margin included. */}
        <PrintedQr code={qr} className="size-[6em]" />
        <span className="flex flex-col items-center gap-[0.3em] text-[0.8em] tracking-[0.08em]">
          <span>{link}</span>
          {passwordLine ? <span>{passwordLine}</span> : null}
        </span>
      </span>
    </span>
  );
}

import { text } from "@/modular/content";
import { drawingLook, drawingOf } from "@/modular/drawing";
import { DRAWING_WHOLE } from "@/modular/sections/cover/card";
import type { SectionValues } from "@/types/modular";

/** The host's drawing, whole, in the middle of the box it is given, whatever its shape. In the paper's ink over its filled shape, as on the Card covers online. */
export function Drawing({
  values,
  className,
}: {
  values: SectionValues;
  className: string;
}) {
  const drawing = drawingOf(text(values, "drawing"));
  return (
    <div
      className={`absolute grid place-items-center [container-type:size] ${drawingLook(drawing)} ${className}`}
    >
      <div
        className={`${DRAWING_WHOLE} text-(--paper-ink) [--drawing-ground:var(--m-surface)] dark-palette:[--drawing-ground:color-mix(in_oklab,var(--m-ink),var(--m-ink-muted)_50%)]`}
      />
    </div>
  );
}

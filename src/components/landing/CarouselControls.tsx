import { Icon } from "@/components/icons";
import { CAROUSEL_ARROW, CAROUSEL_DOT } from "./styles";

/**
 * The row under a landing carousel: an arrow either side of a dot per slide,
 * the shown one's long. The Templates carousel and About Festio's steps on a
 * narrow screen (`StepSwipe`).
 */
export function CarouselControls({
  shown,
  labels,
  onTurn,
  onShow,
  className,
}: {
  shown: number;
  /** The arrows' labels and each dot's ("Show step 3"), one dot per label. */
  labels: { previous: string; next: string; show: string[] };
  onTurn: (by: 1 | -1) => void;
  onShow: (i: number) => void;
  className: string;
}) {
  return (
    <div className={`flex items-center justify-center gap-5 ${className}`}>
      <button
        type="button"
        aria-label={labels.previous}
        onClick={() => onTurn(-1)}
        className={CAROUSEL_ARROW}
      >
        <Icon
          name="arrowRight"
          strokeWidth={1.5}
          className="size-6 rotate-180"
        />
      </button>
      <div className="flex gap-2">
        {labels.show.map((label, i) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            aria-current={i === shown || undefined}
            onClick={() => onShow(i)}
            className={CAROUSEL_DOT}
          />
        ))}
      </div>
      <button
        type="button"
        aria-label={labels.next}
        onClick={() => onTurn(1)}
        className={CAROUSEL_ARROW}
      >
        <Icon name="arrowRight" strokeWidth={1.5} className="size-6" />
      </button>
    </div>
  );
}

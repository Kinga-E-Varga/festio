import { isOn, longDate, text } from "@/modular/content";
import { Mark, markParts } from "@/modular/Mark";
import {
  AMPERSAND,
  HAIRLINE_FRAME,
  EYEBROW,
  HEADING,
  COVER_DATE,
  TONE_TEXT,
} from "@/modular/styles";
import type { VariantProps } from "@/types/modular";
import { Diamonds, FLOWER_CORNER } from "./Flowers";

/*
 * The corners' gap from the sides: when taller than wide the same small gap
 * as at the top and bottom (2% of the shorter side), 4% of the width when
 * wider, so a wide screen gives them room.
 */
const CORNER_GAP =
  "[--corner-x:2cqmin] [@container(aspect-ratio>1)]:[--corner-x:4cqw]";

/*
 * The corners' width. Taller than wide, 90% of the width, but never so
 * tall that the two reach the words: at most 67.5% of a phone's height, 63%
 * of a tablet's. Wider than tall, a share of the width (49.5%, 40.5% past
 * 1600px), at most 83% of the height.
 */
const CORNER_SIZE =
  "[--corner-w:min(90cqw,63cqh)] @max-3xl:[--corner-w:min(90cqw,67.5cqh)] [@container(aspect-ratio>1)_and_(width<1600px)]:[--corner-w:min(49.5cqw,83cqh)] [@container(aspect-ratio>1)_and_(width>=1600px)]:[--corner-w:min(40.5cqw,83cqh)]";

/* The flower corner (`FLOWER_CORNER`), sized and placed for this cover. */
const FLOWERS = `${FLOWER_CORNER} w-(--corner-w) ${CORNER_GAP} ${CORNER_SIZE}`;

/*
 * A card in the second surface colour, in from the cover's edges by its
 * shorter side, and by 5% of its width more at the sides, 4% of its height
 * more at the top and bottom, so a pattern shows only round it. Its edge
 * as every card's (`HAIRLINE_FRAME`): a hairline with the pattern off, none
 * with it on.
 */
const CARD = `absolute inset-x-[calc(min(5cqw,4.5cqh)+5cqw)] inset-y-[calc(min(5cqw,4.5cqh)+4cqh)] ${HAIRLINE_FRAME} bg-(--m-surface-alt)`;

/* The names, growing with the width, never past 80px. */
const COVER_NAMES = `${HEADING} text-[min(48px,11.5cqw)] @3xl:text-[min(80px,6cqw)] leading-[1.1] tracking-[-0.03em] italic`;

/* The divider's fine lines either side of the diamonds. */
const RULE = "h-px w-14 bg-current opacity-50";

/** Three diamonds, the middle one larger, between two fine lines. */
function Divider() {
  return (
    <div className="mb-5 flex items-center gap-2.5 text-[color:var(--m-accent)]">
      <span className={RULE} />
      <Diamonds className="h-2.5 w-9" />
      <span className={RULE} />
    </div>
  );
}

/**
 * A drawn cover, no photo, for a wedding, an engagement or a baptism: the
 * host's flower corner at the bottom left and, turned, at the top right, over
 * a card, and the names and their lines centred between them
 *, then the date and the host's free line. On the page's
 * surface, so a pattern shows round it.
 */
export function Variant({ values, basics, language }: VariantProps) {
  const eyebrow = text(values, "eyebrow");
  /* Use names off: two plain lines in place of the names and their line. */
  const named = isOn(values, "names");
  const names = named ? markParts(values, "names", AMPERSAND) : [];
  const first = named ? "" : text(values, "firstLine");
  const second = text(values, named ? "secondLine" : "nextLine");
  const details = text(values, "details");
  /* The event's own date, in the invitation's language. */
  const date = longDate(basics.date, language);

  return (
    /* The hero's whole spare height, never shorter than a phone's 440px. `data-cover` for the envelope's strip. */
    <div data-cover className="relative flex min-h-110 grow overflow-hidden">
      <div className="absolute inset-0 [container-type:size]">
        <div className={CARD} />
        <div
          className={`${FLOWERS} top-[2cqmin] right-(--corner-x) rotate-180`}
        />
        <div className={`${FLOWERS} bottom-[2cqmin] left-(--corner-x)`} />
        <div className="absolute inset-0 flex flex-col items-center justify-center px-[12cqw] text-center text-[color:var(--m-ink)]">
          {/* With names off there is no secondary "&": the eyebrow takes that colour. */}
          {eyebrow ? (
            <p
              className={`${EYEBROW} ${named ? TONE_TEXT.accent : TONE_TEXT.secondary} mb-3`}
            >
              {eyebrow}
            </p>
          ) : null}
          {names.length > 0 || first || second ? (
            <h1 className={`${COVER_NAMES} mb-6`}>
              {names.length > 0 ? (
                <span className="block">
                  <Mark parts={names} />
                </span>
              ) : first ? (
                <span className="block">{first}</span>
              ) : null}
              {second ? <span className="block">{second}</span> : null}
            </h1>
          ) : null}
          <Divider />
          <p className={COVER_DATE}>{date}</p>
          {details ? (
            <p
              className={`${EYEBROW} ${TONE_TEXT.accent} mt-3 whitespace-pre-line`}
            >
              {details}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

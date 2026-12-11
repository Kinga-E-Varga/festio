"use client";

import { RsvpForm } from "@/components/invitation/RsvpForm";
import { text } from "@/modular/content";
import { BAND_LINE, CARD, ITALIC_LINE, MUTED, PAD } from "@/modular/styles";
import type { VariantProps } from "@/types/modular";
import { PausedCard, ThankYouCard, useReply } from "./reply";
import { SKIN } from "./skin";

/*
 * The heading beside the card from `@3xl`, as with `SPLIT`, at least 6%
 * apart: the heading on the left edge, the card on the right. A row, not a
 * grid, so the heading is served first: it takes up to 350px and gives way
 * only to keep the card at 380px; the card grows into what is left, up to
 * 620px. (A grid shares spare room equally, which left the heading about
 * 118px at 768px.)
 */
const LAYOUT =
  "flex flex-col gap-8 @3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:gap-[6%]";

/* The heading's share of the row. */
const HEADING_COLUMN = "@3xl:min-w-0 @3xl:shrink @3xl:basis-[350px]";

/*
 * The form's card and the thank-you's: centred, up to 560px, while stacked;
 * beside the heading, 380px to 620px.
 */
const CARD_WIDTH =
  "mx-auto w-full max-w-140 @3xl:mx-0 @3xl:max-w-[620px] @3xl:shrink-0 @3xl:grow @3xl:basis-[380px]";

/*
 * The heading on the band: its ink and eyebrow in the band's ink, the only
 * colour the palette promises reads on it, and muted text in that ink's mix
 * toward the band. By the band's colour, so each class is written whole.
 */
const ON_BAND = {
  tertiary:
    "[--m-ink:var(--m-tertiary-ink)] [--m-ink-muted:var(--m-tertiary-ink-muted)] [--m-secondary:var(--m-tertiary-ink)]",
  secondary:
    "[--m-ink:var(--m-secondary-ink)] [--m-ink-muted:var(--m-secondary-ink-muted)] [--m-secondary:var(--m-secondary-ink)]",
};

/**
 * On the band (`tone`, the variant's `band`), in its ink: the intro, centred
 * both ways — no eyebrow, the note like the title's caption — beside the
 * reply form in a card of the page's surface; the form's own colours are the
 * page's, not the band's. Once sent, Split's thank-you card in its place.
 * The form and its skin are Split's. Bold band (`2`) and Colour band (`4`).
 */
export function BoldBand({
  values,
  onRsvp,
  questions,
  repliesPaused,
  tone,
}: VariantProps & { tone: keyof typeof ON_BAND }) {
  const { form, send, sending, failure, paused } = useReply(
    onRsvp,
    questions,
    repliesPaused,
  );
  const heading = text(values, "heading");
  const note = text(values, "note");

  return (
    <div className={`${LAYOUT} ${PAD}`}>
      <div
        className={`flex flex-col items-center gap-5 ${HEADING_COLUMN} ${ON_BAND[tone]}`}
      >
        {/* Set as the band's date, in the band's ink. */}
        {heading ? (
          <h2 className={`${BAND_LINE} text-center text-[color:var(--m-ink)]`}>
            {heading}
          </h2>
        ) : null}
        {/* The note in the title caption's style. */}
        {note ? (
          <p
            className={`${ITALIC_LINE} ${MUTED} text-center whitespace-pre-line`}
          >
            {note}
          </p>
        ) : null}
      </div>
      {paused ? (
        <PausedCard className={CARD_WIDTH} />
      ) : form.derived.sent ? (
        <ThankYouCard values={values} className={CARD_WIDTH} />
      ) : (
        <div className={`${CARD} ${CARD_WIDTH} bg-[var(--m-surface)]`}>
          <RsvpForm
            form={form}
            skin={SKIN}
            onSubmit={send}
            sending={sending}
            failure={failure}
          />
        </div>
      )}
    </div>
  );
}

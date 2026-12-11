"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { useReplySend } from "@/components/invitation/useReplySend";
import { useRsvpForm } from "@/components/invitation/useRsvpForm";
import { text } from "@/modular/content";
import { CardIcon } from "@/modular/cards/CardIcon";
import { BODY, CARD, H3, MUTED } from "@/modular/styles";
import type { Question } from "@/db/schemas/event";
import type { VariantProps } from "@/types/modular";

/**
 * The reply form's state and its Send, shared by Split and Band.
 */
export function useReply(
  onRsvp: VariantProps["onRsvp"],
  questions?: Question[],
  repliesPaused?: boolean,
) {
  const form = useRsvpForm(questions);
  const { send, sending, failure, stopped } = useReplySend(
    form,
    onRsvp,
    repliesPaused,
  );

  return { form, send, sending, failure, paused: stopped };
}

/*
 * The box that takes the form's place: as tall as the form roughly was, so
 * the page doesn't jump up. The thank-you and the paused card share it.
 */
const STAND_IN =
  "flex min-h-72 flex-col items-center justify-center bg-[var(--m-surface)] text-center @3xl:min-h-80";

/**
 * The thank-you card that takes the form's place once sent, a "Thank you"
 * line over its heading, as tall as the form roughly was, so the page
 * doesn't jump up on Send. The heading takes focus as it appears, so a
 * screen reader says it and keyboard focus doesn't fall to the page top.
 * Shared by Split and Band.
 */
export function ThankYouCard({
  values,
  className = "",
}: {
  values: VariantProps["values"];
  className?: string;
}) {
  const reply = useTranslations("Rsvp");
  const heading = useRef<HTMLHeadingElement>(null);
  /* Once, as the card appears — not again on every render after. */
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const thanks = text(values, "thanks");
  const thankYou = text(values, "thankYou");

  return (
    <div className={`${CARD} ${className} ${STAND_IN}`}>
      <CardIcon name="check" tone="accent" />
      {thankYou ? <p className={`${H3} mt-5`}>{thankYou}</p> : null}
      <h3
        ref={heading}
        tabIndex={-1}
        className={`${H3} ${thankYou ? "mt-1.5" : "mt-5"} mb-2 text-[color:var(--m-secondary)]! outline-none`}
      >
        {thanks || reply("sentTitle")}
      </h3>
      <p className={`${BODY} ${MUTED} max-w-xs`}>{reply("sentNote")}</p>
    </div>
  );
}

/**
 * In the form's place while replies are closed (time, cap): the phone on its
 * disc, the guest's way on, and the closed line in the thank-you's "Thank
 * you!" style. Guests are told only that, never why. Shared by Split and Band.
 */
export function PausedCard({ className = "" }: { className?: string }) {
  const reply = useTranslations("Rsvp");
  return (
    <div className={`${CARD} ${className} ${STAND_IN}`}>
      <CardIcon name="phone" tone="accent" />
      <p className={`${H3} mt-5 max-w-xs text-balance`}>{reply("paused")}</p>
    </div>
  );
}

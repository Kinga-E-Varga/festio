"use client";

import { RsvpForm } from "@/components/invitation/RsvpForm";
import { SectionHeading } from "@/modular/SectionHeading";
import { PAD, SPLIT } from "@/modular/styles";
import type { VariantProps } from "@/types/modular";
import { PausedCard, ThankYouCard, useReply } from "./reply";
import { SKIN } from "./skin";

/**
 * The intro beside the reply form; once sent, the thank-you card in its
 * place. The form is the shared one, in this variant's own skin.
 */
export function Variant({
  values,
  onRsvp,
  questions,
  repliesPaused,
}: VariantProps) {
  const { form, send, sending, failure, paused } = useReply(
    onRsvp,
    questions,
    repliesPaused,
  );

  return (
    <div className={`${SPLIT} items-start ${PAD}`}>
      <SectionHeading values={values} align="start" />
      {paused ? (
        <PausedCard />
      ) : form.derived.sent ? (
        <ThankYouCard values={values} />
      ) : (
        <div className="w-full">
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

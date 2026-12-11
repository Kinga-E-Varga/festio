"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { RsvpSubmit } from "@/types/invitation";
import type { RsvpFailure } from "./RsvpForm";
import type { RsvpFormState } from "./useRsvpForm";

/**
 * A reply form's Send, the same for a simple invitation's panel and a
 * modular one's RSVP section: it waits for the answer and turns it into
 * what the guest sees. Sent: Thank you. Replies closed since the page
 * loaded (time, cap): stopped, as when `paused` from the start. Locked or
 * taken down: the page again, now the password or not found. Anything
 * else: a message, the answers kept.
 */
export function useReplySend(
  form: RsvpFormState,
  onSubmit?: RsvpSubmit,
  paused = false,
) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<RsvpFailure | null>(null);
  const [closed, setClosed] = useState(false);

  async function send() {
    const payload = form.buildPayload();
    if (!payload) return;
    setSending(true);
    setFailure(null);
    try {
      const result = await onSubmit?.(payload);
      if (!result || result.success) {
        form.markSent();
      } else if (result.error === "closed" || result.error === "paused") {
        setClosed(true);
      } else if (result.error === "locked" || result.error === "notFound") {
        router.refresh();
      } else {
        setFailure(result.error === "tooMany" ? "tooMany" : "tryAgain");
      }
    } catch {
      /* The request itself failed (offline, a new deploy): what was typed stays. */
      setFailure("tryAgain");
    } finally {
      setSending(false);
    }
  }

  return { send, sending, failure, stopped: paused || closed };
}

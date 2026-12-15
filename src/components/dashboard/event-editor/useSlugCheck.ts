"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { checkSlug } from "@/actions/slug";
import {
  isReservedSlug,
  isValidSlug,
  SLUG_MAX,
  SLUG_MIN,
  slugSuggestions,
} from "@/lib/slug";

/** The server's answer for one typed link. */
interface SlugAnswer {
  slug: string;
  free: boolean;
  suggestions: string[];
}

/** How long typing has to pause before a link is checked with the server. */
const SLUG_CHECK_DELAY = 300;

/**
 * A typed link checked as the host types: its error in words, and free links
 * to offer instead of a taken or reserved one. Links are unique across
 * Festio, so only the server knows a taken one. `slug` is already
 * normalised; `original` is the event's own link (`""` for an event not made
 * yet), never checked; `year` goes into the suggestions.
 */
export function useSlugCheck(
  eventId: string | null,
  slug: string,
  original: string,
  year: string,
): { slugError: string | null; slugOptions: string[] } {
  const t = useTranslations("EventEditor");
  /* The last link the server checked. */
  const [answer, setAnswer] = useState<SlugAnswer | null>(null);

  /* Only a new, well-formed link is worth asking about. */
  const check = slug !== original && isValidSlug(slug);

  useEffect(() => {
    if (!check) return;
    /* An answer that comes back after the host typed on is dropped. */
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const result = await checkSlug(eventId, slug, year);
        if (current && result.success) setAnswer({ slug, ...result.data });
      } catch {
        /* Offline: no hint, the save still checks. */
      }
    }, SLUG_CHECK_DELAY);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [check, slug, eventId, year]);

  const taken = check && answer?.slug === slug && !answer.free ? answer : null;

  let slugError: string | null = null;
  if (slug.length < SLUG_MIN) {
    slugError = t("slugTooShort", { min: SLUG_MIN });
  } else if (slug.length > SLUG_MAX) {
    slugError = t("slugTooLong", { max: SLUG_MAX });
  } else if (slug !== original && isReservedSlug(slug)) {
    /* A name reserved later never stops an event that already has it. */
    slugError = t("slugReserved");
  } else if (taken) {
    slugError = t("slugTaken");
  }
  let slugOptions: string[] = [];
  if (taken) {
    slugOptions = taken.suggestions;
  } else if (slugError && slug.length >= SLUG_MIN) {
    /* A reserved name: these are unchecked, so the save may still find one taken. */
    slugOptions = slugSuggestions(slug, year);
  }
  return { slugError, slugOptions };
}

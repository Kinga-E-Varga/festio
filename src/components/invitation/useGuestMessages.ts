"use client";

import { type AbstractIntlMessages, useLocale, useMessages } from "next-intl";
import type { Language } from "@/lib/language";

/**
 * The words an editor's preview is drawn with: the guest page's catalog in
 * the invitation's `language`; the host's own when it is the same language
 * or no catalogs were sent (a preview outside an event).
 */
export function useGuestMessages(
  language: Language,
  catalogs: Partial<Record<Language, AbstractIntlMessages>> | undefined,
): AbstractIntlMessages {
  const hostLocale = useLocale();
  const hostMessages = useMessages();
  return (
    (language === hostLocale ? undefined : catalogs?.[language]) ?? hostMessages
  );
}

import type { AbstractIntlMessages } from "next-intl";
import { LANGUAGES, type Language } from "@/lib/language";

/**
 * One catalog, for one language. The only place the path to `messages/` is
 * written: the host app reaches it through `request.ts`, and guest pages
 * reach it directly, because an invitation's language is its own and has
 * nothing to do with the request's locale.
 */
export async function loadMessages(language: Language) {
  return (await import(`../../messages/${language}.json`)).default;
}

/** The namespaces an invitation's guest page reads, in the invitation's language. */
const GUEST_NAMESPACES = ["Rsvp", "Print", "Sections", "Envelope", "Missing"];

/**
 * The guest namespaces of every language, for a page that learns the
 * invitation's language only in the browser (a draft's editor).
 */
export async function loadGuestCatalogs(): Promise<
  Record<Language, AbstractIntlMessages>
> {
  const catalogs = await Promise.all(
    LANGUAGES.map(async (language) => {
      const all: AbstractIntlMessages = await loadMessages(language);
      const guest = GUEST_NAMESPACES.map((name) => [name, all[name]]);
      return [language, Object.fromEntries(guest)] as const;
    }),
  );
  return Object.fromEntries(catalogs) as Record<Language, AbstractIntlMessages>;
}

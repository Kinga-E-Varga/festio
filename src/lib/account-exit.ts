import { getPathname } from "@/i18n/navigation";
import type { Language } from "@/lib/language";

/**
 * Where a deleted account's browser goes, and the mark in the address that
 * page reads once: the home page's "Your account was deleted" toast, or
 * sign-in's "couldn't finish" notice.
 */
export const ACCOUNT_EXITS = {
  deleted: { pathname: "/", mark: "accountDeleted" },
  unfinished: { pathname: "/sign-in", mark: "deleteUnfinished" },
} as const;

/** A full page load to `exit` in `locale`, so nothing of the account stays in the tab. */
export function leaveAccount(
  exit: keyof typeof ACCOUNT_EXITS,
  locale: Language,
): void {
  const { pathname, mark } = ACCOUNT_EXITS[exit];
  window.location.assign(
    getPathname({ href: { pathname, query: { [mark]: "1" } }, locale }),
  );
}

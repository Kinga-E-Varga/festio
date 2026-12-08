/* What went wrong with a Firebase sign-in or email link, in the host's words (`Auth` messages). */

/** Keys into `Auth` for what went wrong, in words a host can act on. */
export type Problem =
  | "wrongLogin"
  | "emailTaken"
  | "passwordAccount"
  | "again"
  | "tooMany"
  | "offline"
  | "expired"
  | "failed";

/** Firebase's error codes, as the host's problem; null for a popup they closed. */
export function problemOf(error: unknown): Problem | null {
  switch ((error as { code?: unknown }).code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "wrongLogin";
    case "auth/email-already-in-use":
      return "emailTaken";
    case "auth/account-exists-with-different-credential":
      return "passwordAccount";
    case "auth/too-many-requests":
      return "tooMany";
    case "auth/network-request-failed":
      return "offline";
    /* An email's link (confirm, reset) that was used, expired or cut short. */
    case "auth/invalid-action-code":
    case "auth/expired-action-code":
      return "expired";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return null;
    default:
      return "failed";
  }
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The same, on an email link's page (confirm, reset): the account it was
 * for being gone or disabled reads as a link that can't be used, never as a
 * wrong login there's no form for.
 */
export function linkProblemOf(error: unknown): Problem {
  switch ((error as { code?: unknown }).code) {
    case "auth/user-not-found":
    case "auth/user-disabled":
      return "expired";
    default:
      return problemOf(error) ?? "failed";
  }
}

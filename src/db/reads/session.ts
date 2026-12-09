import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getLocale } from "next-intl/server";
import { auth } from "@/db/admin";
import { redirect } from "@/i18n/navigation";

/** The signed-in host's Firebase session cookie; the one name Firebase hosting forwards. */
export const SESSION_COOKIE = "__session";

/** How Festio's own cookies are set: never read by page scripts, sent only over HTTPS outside dev. */
export const PRIVATE_COOKIE = {
  httpOnly: true,
  secure: process.env.NODE_ENV !== "development",
  sameSite: "lax",
  path: "/",
} as const;

/** Firebase's advice: only trust a sign-in made in the last few minutes, never an old token. */
export const FRESH_SIGN_IN_SECONDS = 5 * 60;

/**
 * The session cookie's uid, or null: no cookie, or one that is expired or not
 * Firebase's. `revoked` also asks Firebase, over the network, whether the
 * session was revoked or the account disabled.
 */
async function sessionUid(revoked: boolean): Promise<string | null> {
  await connection();
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  try {
    return (await auth.verifySessionCookie(value, revoked)).uid;
  } catch {
    return null;
  }
}

/**
 * The signed-in host's uid, or null, for showing a page: the cookie is
 * checked on the server alone, so a revoked session still sees pages until
 * the cookie expires. Anything that writes uses `loadActiveHostId`. Once per request.
 */
export const loadHostId = cache(() => sessionUid(false));

/**
 * The signed-in host's uid, or null, for anything that changes data or hands
 * out access: also refused when the session was revoked or the account disabled.
 */
export const loadActiveHostId = cache(() => sessionUid(true));

/** Signed out, to sign-in instead. */
export async function toSignIn(): Promise<never> {
  return redirect({ href: "/sign-in", locale: await getLocale() });
}

/** The signed-in host's uid for a page; signed out, the page goes to sign-in instead. */
export async function requireHostId(): Promise<string> {
  return (await loadHostId()) ?? toSignIn();
}

/** The signed-in host's uid for an action, revocation checked; else to sign-in. */
export async function requireActiveHostId(): Promise<string> {
  return (await loadActiveHostId()) ?? toSignIn();
}

/**
 * Whether the host just proved it's them again (password or Google, in the
 * browser): the token is valid, it's the signed-in host's, and fresh.
 */
export async function freshSignIn(idToken: string): Promise<boolean> {
  const uid = await loadActiveHostId();
  if (!uid) return false;
  try {
    const decoded = await auth.verifyIdToken(idToken, true);
    return (
      decoded.uid === uid &&
      Date.now() / 1000 - decoded.auth_time <= FRESH_SIGN_IN_SECONDS
    );
  } catch {
    return false;
  }
}

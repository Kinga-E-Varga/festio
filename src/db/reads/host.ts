import { cache } from "react";
import { connection } from "next/server";
import { auth, db } from "@/db/admin";
import { paths } from "@/db/paths";
import { parseCard } from "@/db/reads/parse";
import { userSchema } from "@/db/schemas/user";
import {
  loadActiveHostId,
  loadHostId,
  requireHostId,
  toSignIn,
} from "@/db/reads/session";

export interface Host {
  id: string;
  name: string;
  initials: string;
  /** When they last opened the latest replies; undefined = never. */
  lastVisit?: Date;
  /** Their email confirmed, as their card last heard: the banner only, never a check. */
  emailVerified: boolean;
  /** When their free event was made; undefined = never. Create's Checkout, never a check. */
  freeEventAt?: Date;
}

/** "Maria Ionescu" → "MI": the first letter of the first two words. */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

/** The signed-in host, or null: signed out, or a session whose `users` card is gone (a deleted account's). */
export const loadHostOrNull = cache(async (): Promise<Host | null> => {
  await connection();
  const uid = await loadHostId();
  if (!uid) return null;
  const snapshot = await db.doc(paths.user(uid)).get();
  const user = parseCard(userSchema, paths.user(uid), snapshot.data());
  if (!user) return null;
  return {
    id: uid,
    name: user.name,
    initials: initials(user.name),
    lastVisit: user.lastVisit?.toDate(),
    emailVerified: user.emailVerified === true,
    freeEventAt: user.freeEventAt?.toDate(),
  };
});

/**
 * The signed-in host for a page. No session, or one whose login is gone (a
 * deleted account's copied cookie): to sign-in. A live login without a
 * readable card is a data problem: an error, never a loop with sign-in,
 * which sends a live login straight back here.
 */
export async function loadHost(): Promise<Host> {
  const host = await loadHostOrNull();
  if (host) return host;
  const uid = await loadActiveHostId();
  if (uid) throw new Error(`Signed in as ${uid}, but no readable users card.`);
  return toSignIn();
}

/**
 * How the host signs in: their email, whether they have a password (else
 * Google only), and whether Firebase says the email is confirmed, as of now.
 */
export interface HostLogin {
  email: string;
  password: boolean;
  emailVerified: boolean;
}

/** The signed-in host's login, so a step that asks "is it you?" knows which way to ask. */
export const loadHostLogin = cache(async (): Promise<HostLogin> => {
  await connection();
  let user;
  try {
    user = await auth.getUser(await requireHostId());
  } catch (error) {
    /* The login is gone but the card isn't yet: a deletion in progress. */
    if ((error as { code?: string }).code === "auth/user-not-found") {
      return toSignIn();
    }
    throw error;
  }
  return {
    email: user.email ?? "",
    password: user.providerData.some(
      (provider) => provider.providerId === "password",
    ),
    emailVerified: user.emailVerified,
  };
});

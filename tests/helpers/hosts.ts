import { Timestamp } from "firebase-admin/firestore";
import { auth, db } from "@/db/admin";
import { paths } from "@/db/paths";
import { newId } from "@/lib/id";
import { NOW } from "./events";

/*
 * Hosts for the account deletion tests, on the test Auth emulator: a fresh
 * login and `users` card each, so tests never share one.
 */

/** A fresh host: their login and their `users` card, marked as being deleted (at NOW) or not. */
export async function newHost({ marked = false } = {}): Promise<string> {
  const uid = `host-${newId()}`;
  await auth.createUser({ uid, email: `${uid}@festio.test` });
  await db.doc(paths.user(uid)).set({
    name: "Ana",
    language: "en",
    joinedAt: Timestamp.fromDate(new Date("2026-01-01T00:00:00Z")),
    terms: {
      version: "2026-01",
      acceptedAt: Timestamp.fromDate(new Date("2026-01-01T00:00:00Z")),
    },
    ...(marked && { deletingAt: Timestamp.fromDate(NOW) }),
  });
  return uid;
}

/** Whether the login is gone: Firebase says it has no such user. */
export async function loginGone(uid: string): Promise<boolean> {
  try {
    await auth.getUser(uid);
    return false;
  } catch (error) {
    return (error as { code?: string }).code === "auth/user-not-found";
  }
}

import { auth, db } from "@/db/admin";
import { paths } from "@/db/paths";

/**
 * Marks the host's email confirmed on their `users` card, once Firebase has
 * said so. Already marked, or no card: nothing is written.
 */
export async function writeEmailVerified(uid: string): Promise<void> {
  const ref = db.doc(paths.user(uid));
  const card = await ref.get();
  if (!card.exists || card.get("emailVerified") === true) return;
  await ref.update({ emailVerified: true });
}

/**
 * Asks Firebase now whether the host's email is confirmed; when it is, their
 * card hears it too, so the dashboard's banner goes.
 */
export async function syncEmailVerified(uid: string): Promise<boolean> {
  const { emailVerified } = await auth.getUser(uid);
  if (emailVerified) await writeEmailVerified(uid);
  return emailVerified;
}

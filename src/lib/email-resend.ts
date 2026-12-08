import { clientAuth } from "@/lib/firebase-client";
import { sendVerificationTo } from "@/lib/email-actions";
import { hostUid } from "@/lib/firebase-live";
import type { Language } from "@/lib/language";

/**
 * Sends the confirm-your-email link again to the signed-in host: the tab
 * signs in to Firebase from the session cookie first. Throws Firebase's error.
 */
export async function sendVerification(language: Language): Promise<void> {
  await hostUid();
  const user = clientAuth().currentUser;
  if (!user) throw new Error("Not signed in to Firebase");
  await sendVerificationTo(user, language);
}

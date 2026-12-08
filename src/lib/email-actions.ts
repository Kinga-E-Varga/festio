import {
  sendEmailVerification,
  sendPasswordResetEmail,
  type User,
} from "firebase/auth";
import { clientAuth } from "@/lib/firebase-client";
import type { Language } from "@/lib/language";

/*
 * The emails Firebase sends for Festio, from the browser: confirm the email,
 * reset the password. Their links open `/auth/action` (the console's custom
 * action URL). Each speaks the host's app language. The signed-in host's
 * resend is `email-resend.ts`: it needs Firestore's sign-in, which the
 * sign-in pages don't load.
 */

/** Sends the confirm-your-email link to a login made just now (sign-up). */
export async function sendVerificationTo(
  user: User,
  language: Language,
): Promise<void> {
  clientAuth().languageCode = language;
  await sendEmailVerification(user);
}

/**
 * Sends a reset-password link. An email with no account answers the same as
 * one with an account, so nobody can use it to learn who has one.
 */
export async function sendReset(
  email: string,
  language: Language,
): Promise<void> {
  clientAuth().languageCode = language;
  try {
    await sendPasswordResetEmail(clientAuth(), email);
  } catch (error) {
    if ((error as { code?: unknown }).code !== "auth/user-not-found") {
      throw error;
    }
  }
}

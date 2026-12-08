"use server";

import { refresh } from "next/cache";
import { loadActiveHostId } from "@/db/reads/session";
import { syncEmailVerified } from "@/db/writes/user";
import type { ActionResult } from "@/types/actions";

/**
 * Asks Firebase whether the signed-in host's email is confirmed now; when it
 * is, their card hears it, and the dashboard's banner goes. The verify page
 * calls it, and the banner's "I've confirmed it". Signed out: `failed`.
 */
export async function confirmEmail(): Promise<
  ActionResult<{ verified: boolean }>
> {
  /* No redirect when signed out: the verify page calls it mid-confirm. */
  const hostId = await loadActiveHostId();
  if (!hostId) return { success: false, error: "failed" };
  try {
    const verified = await syncEmailVerified(hostId);
    if (verified) refresh();
    return { success: true, data: { verified } };
  } catch (error) {
    console.error("Checking the email failed", error);
    return { success: false, error: "failed" };
  }
}

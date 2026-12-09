"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { freshSignIn, SESSION_COOKIE } from "@/db/reads/session";
import { DeletionUnfinished, deleteOwnAccount } from "@/db/writes/account";
import { SaveRefused, type SaveError } from "@/db/writes/save";
import { hostSave } from "@/actions/host-save";
import type { ActionResult } from "@/types/actions";

/**
 * Deletes the signed-in host's account with everything in it. The host
 * signed in again just now to confirm it. A refusal (an upcoming event)
 * keeps the session; a stop halfway ends it, and the nightly job or a new
 * delete finishes.
 */
export async function deleteAccount(input: {
  idToken: string;
}): Promise<ActionResult<undefined, SaveError>> {
  const schema = z.object({ idToken: z.string().min(1) });
  return hostSave(
    schema,
    input,
    async (hostId, { idToken }) => {
      if (!(await freshSignIn(idToken))) throw new SaveRefused("wrongPassword");
      let unfinished = false;
      try {
        await deleteOwnAccount(hostId, new Date());
      } catch (error) {
        if (!(error instanceof DeletionUnfinished)) throw error;
        console.error("Deleting the account stopped halfway", error);
        unfinished = true;
      }
      /* Deleted, or stopped after the mark: either way the session is over. */
      (await cookies()).delete(SESSION_COOKIE);
      if (unfinished) throw new SaveRefused("unfinished");
    },
    /* Not a save: a host who used up this hour's saves can still leave. The fresh sign-in is the guard. */
    { refresh: false, limit: false },
  );
}

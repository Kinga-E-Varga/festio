"use client";

import type { SaveError } from "@/db/writes/save";

/** A photo upload turned down: the route's reason, shown as a `SaveErrors` message. */
export class UploadRefused extends Error {
  constructor(readonly reason: SaveError) {
    super(`Upload refused: ${reason}`);
    this.name = "UploadRefused";
  }
}

/** The session ended before an upload: the editor sends the host to sign-in, as a signed-out Server Action does. */
export class SignedOut extends Error {
  constructor() {
    super("Signed out");
    this.name = "SignedOut";
  }
}

/** One shrunk photo into the event's folder at Save; answers its stored path. Throws `SignedOut` on a 401. */
export async function uploadPhoto(
  eventId: string,
  blob: Blob,
  /** A draft photo's key: sent again, the server answers with the one it stored. */
  key?: string,
): Promise<string> {
  const body = new FormData();
  body.append("event", eventId);
  if (key) body.append("name", key);
  const name = blob.type === "image/jpeg" ? "photo.jpg" : "photo.webp";
  body.append("photo", blob, name);
  let response: Response;
  try {
    response = await fetch("/api/photos", { method: "POST", body });
  } catch {
    throw new UploadRefused("failed");
  }
  if (response.status === 401) throw new SignedOut();
  const result = (await response.json().catch(() => ({}))) as {
    path?: string;
    error?: SaveError;
  };
  if (response.ok && result.path) return result.path;
  throw new UploadRefused(result.error ?? "failed");
}

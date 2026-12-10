"use client";

/**
 * Dev only, a template's preview: a picked photo into
 * `public/modular/samples/` through the dev server; answers its path, or
 * throws `SampleUploadError` with the reason.
 */
/** The dev server's reason a sample photo wasn't saved, shown as it is. */
export class SampleUploadError extends Error {}

export async function uploadSamplePhoto(photo: File): Promise<string> {
  const body = new FormData();
  body.append("photo", photo);
  const response = await fetch("/api/dev/sample-photo", {
    method: "POST",
    body,
  });
  const result = (await response.json()) as { path?: string; error?: string };
  if (!response.ok || !result.path)
    throw new SampleUploadError(result.error ?? "Not saved.");
  return result.path;
}

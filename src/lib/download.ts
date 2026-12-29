export type DownloadResult = "done" | "tooMany" | "empty" | "failed";

/**
 * Asks one of Festio's own routes for a file (POST, with `body` as JSON) and
 * hands it to the browser to save. How it went: `tooMany` is the hour's
 * limit, `empty` nothing to put in it.
 */
export async function downloadFile(
  path: string,
  body?: unknown,
): Promise<DownloadResult> {
  try {
    const answer = await fetch(path, {
      method: "POST",
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
    if (answer.status === 429) return "tooMany";
    if (answer.status === 409) return "empty";
    if (!answer.ok) return "failed";
    const name = /filename="([^"]+)"/.exec(
      answer.headers.get("Content-Disposition") ?? "",
    )?.[1];
    const url = URL.createObjectURL(await answer.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = name ?? "festio";
    link.click();
    /* The browser reads it a moment after the click. */
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return "done";
  } catch {
    return "failed";
  }
}

/**
 * Asks for the event's card as a PDF (`/api/prints`) and hands it to the
 * browser to save. How it went: `tooMany` is the hour's limit.
 */
export async function downloadPdf(
  eventId: string,
): Promise<"done" | "tooMany" | "failed"> {
  try {
    const answer = await fetch(`/api/prints/${eventId}`, { method: "POST" });
    if (answer.status === 429) return "tooMany";
    if (!answer.ok) return "failed";
    const name = /filename="([^"]+)"/.exec(
      answer.headers.get("Content-Disposition") ?? "",
    )?.[1];
    const url = URL.createObjectURL(await answer.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = name ?? "festio.pdf";
    link.click();
    /* The browser reads it a moment after the click. */
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return "done";
  } catch {
    return "failed";
  }
}

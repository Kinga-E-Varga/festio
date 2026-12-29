/** Longer than the service gives one PDF (`JOB_MS` in `printer/server.mjs`), with room for its start after a quiet while. */
const WAIT_MS = 60_000;
/** Google's own server for a running service's identity; it answers only inside Google Cloud. */
const IDENTITY =
  "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity";

/**
 * A paper page (`/paper/…`) as a PDF, from the PDF service (`printer/`), or
 * null when it can't be made. The service is private: on Google Cloud each
 * call says who asks; a local one (`http:`) takes any.
 */
export async function makePdf(path: string): Promise<ArrayBuffer | null> {
  const service = process.env.PRINTER_URL;
  try {
    if (!service) throw new Error("PRINTER_URL is not set");
    const signal = AbortSignal.timeout(WAIT_MS);
    const headers = service.startsWith("https:")
      ? { Authorization: `Bearer ${await identityFor(service, signal)}` }
      : undefined;
    const answer = await fetch(`${service}/pdf`, {
      method: "POST",
      headers,
      body: JSON.stringify({ path }),
      cache: "no-store",
      signal,
    });
    if (!answer.ok) throw new Error(`The service answered ${answer.status}`);
    return await answer.arrayBuffer();
  } catch (error) {
    console.error("No PDF made", error);
    return null;
  }
}

async function identityFor(
  service: string,
  signal: AbortSignal,
): Promise<string> {
  const url = `${IDENTITY}?audience=${encodeURIComponent(service)}`;
  const answer = await fetch(url, {
    headers: { "Metadata-Flavor": "Google" },
    cache: "no-store",
    signal,
  });
  if (!answer.ok) throw new Error(`No identity: ${answer.status}`);
  return answer.text();
}

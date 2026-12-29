import { createHmac, timingSafeEqual } from "node:crypto";
import { PAPER_PASS_SECONDS } from "@/lib/config";

/*
 * The server's own secret signs what a visitor holds (the unlocked-password
 * cookie) and scrambles what is stored about them (their IP), so neither can
 * be made or reversed without it. Dev uses a dummy one (`.env.development`);
 * the real one lives in Secret Manager. No Next or React here: writes use it.
 */

function secret(): string {
  const value = process.env.FESTIO_SECRET;
  if (!value) throw new Error("FESTIO_SECRET is not set");
  return value;
}

/** A value signed with the server's secret: the same value, the same result. */
export function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

/** Whether two signed values match, without telling how close a wrong one came. */
function sameSigned(a: string, b: string): boolean {
  const first = Buffer.from(a);
  const second = Buffer.from(b);
  return first.length === second.length && timingSafeEqual(first, second);
}

/**
 * What a visitor's browser keeps once it typed a Protected invitation's
 * password. Built from the password, so a new password locks everyone out.
 */
export function unlockToken(eventId: string, password: string): string {
  return sign(`unlock:${eventId}:${password}`);
}

/** Whether what a browser holds opens the event as its password stands now. */
export function unlockMatches(
  held: string | undefined,
  eventId: string,
  password: string | undefined,
): boolean {
  return Boolean(
    held && password && sameSigned(held, unlockToken(eventId, password)),
  );
}

/** The signature of a pass to one event's paper page, good until `expires` (ms). */
function signPass(eventId: string, expires: string): string {
  return sign(`paper:${eventId}:${expires}`);
}

/**
 * What opens an event's paper page (the card as it is printed) to the PDF
 * service, which has no host's session: for this event alone, and only for
 * `PAPER_PASS_SECONDS`.
 */
export function paperPass(eventId: string, now: Date): string {
  const expires = String(now.getTime() + PAPER_PASS_SECONDS * 1000);
  return `${expires}.${signPass(eventId, expires)}`;
}

/** Whether a pass opens this event's paper page now. */
export function passOpens(
  pass: string | undefined,
  eventId: string,
  now: Date,
): boolean {
  const [expires, signed] = (pass ?? "").split(".");
  if (!expires || !signed) return false;
  return (
    sameSigned(signed, signPass(eventId, expires)) &&
    now.getTime() <= Number(expires)
  );
}

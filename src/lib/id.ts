/**
 * A random UUID. `crypto.randomUUID` exists only on secure pages (HTTPS,
 * localhost), so a phone on the dev server's network address lacks it;
 * `getRandomValues` works everywhere and gives the same kind of id.
 */
export function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  /* The version (4) and variant bits a UUID carries. */
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** A lower-case UUID v4, the shape `newId` makes; photo paths are built on it. */
export const UUID_PATTERN =
  "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";

const UUID = new RegExp(`^${UUID_PATTERN}$`);

/** An id the browser picked (a draft's event id, a draft photo's name): exactly a lower-case UUID v4. */
export function isUuid(value: string): boolean {
  return UUID.test(value);
}

/** A host's photos: how a value names one, and the plain walks over an invitation's values. */

const PHOTO_PATH =
  /^events\/[^/]+\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** A megabyte, as the photo limits in `config.ts` count it. */
export const MB = 1048576;

/** The Storage folder of one event's photos. */
export function photoFolder(eventId: string): string {
  return `events/${eventId}/`;
}

/** A stored photo: exactly `events/<id>/<lower-case UUID v4>`, nothing around it. */
export function isPhotoPath(value: string): boolean {
  return PHOTO_PATH.test(value);
}

/** A photo picked in the editor and not saved yet. */
export function isLocalPhoto(value: string): boolean {
  return value.startsWith("blob:");
}

/** A template's sample photo, served from this site: a path, never `//` or `/\` (another host to a browser). */
export function isSamplePhoto(value: string): boolean {
  return value.startsWith("/") && !/^\/[/\\]/.test(value);
}

/** Every string anywhere in `values` that `test` accepts, distinct, first seen first. */
function stringsWhere(values: unknown, test: (s: string) => boolean): string[] {
  const found = new Set<string>();
  const walk = (value: unknown) => {
    if (typeof value === "string") {
      if (test(value)) found.add(value);
    } else if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (value !== null && typeof value === "object") {
      Object.values(value).forEach(walk);
    }
  };
  walk(values);
  return [...found];
}

/** The stored photos an invitation's values point at. */
export function photoPathsOf(values: unknown): string[] {
  return stringsWhere(values, isPhotoPath);
}

/** The picked-but-unsaved photos an invitation's values point at. */
export function localPhotosOf(values: unknown): string[] {
  return stringsWhere(values, isLocalPhoto);
}

/** A copy of `values` with every string that is a key of `swap` replaced by its value. */
export function replacePhotos<T>(
  values: T,
  swap: ReadonlyMap<string, string>,
): T {
  const walk = (value: unknown): unknown => {
    if (typeof value === "string") return swap.get(value) ?? value;
    if (Array.isArray(value)) return value.map(walk);
    if (value !== null && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, walk(item)]),
      );
    }
    return value;
  };
  return walk(values) as T;
}

/** Where a stored photo is served on this site. */
export function photoUrl(path: string): string {
  return "/api/photos/" + path.slice("events/".length);
}

"use client";

import { useEffect, useRef, useState } from "react";
import { localPhotosOf, photoPathsOf, replacePhotos } from "@/lib/photos";
import { shrinkPhoto } from "@/lib/shrink-photo";
import type { ModularState } from "@/types/modular";
import { UploadRefused, uploadPhoto } from "./upload-photos";

/**
 * The photos a host picked in the editor and hasn't saved: each shrunk and
 * kept in the browser as a `blob:` URL until Save uploads the ones the card
 * uses. `state` is the editor's, `saved` what Save last kept, `preview` the
 * state the invitation draws (it may lag behind `state`). `initial` (a
 * draft's photos, by their fresh `blob:` URLs) are tries from the start.
 */
export function usePhotoTries(
  state: ModularState,
  saved: ModularState,
  preview: ModularState,
  initial?: ReadonlyMap<string, Blob>,
) {
  const [tries, setTries] = useState<ReadonlyMap<string, Blob>>(
    () => initial ?? new Map(),
  );
  /* Every URL still made, so leaving the editor revokes them. */
  const made = useRef(new Set<string>(initial?.keys()));
  /* Tries dropped but not revoked yet: the preview may still draw one. */
  const dropped = useRef(new Set<string>());
  /* Mounted: a remount straight after the cleanup (Strict Mode, Fast Refresh) keeps the URLs. */
  const mounted = useRef(false);

  useEffect(() => {
    const urls = made.current;
    mounted.current = true;
    return () => {
      mounted.current = false;
      /* Revoked only if the editor really left: a draft's photos are made before it mounts. */
      window.setTimeout(() => {
        if (mounted.current) return;
        urls.forEach((url) => URL.revokeObjectURL(url));
        urls.clear();
      });
    };
  }, []);

  /* A dropped try is revoked once neither the state nor the drawn preview uses it. */
  useEffect(() => {
    if (dropped.current.size === 0) return;
    const drawn = new Set([
      ...localPhotosOf(state.values),
      ...localPhotosOf(preview.values),
    ]);
    dropped.current.forEach((url) => {
      if (drawn.has(url)) return;
      URL.revokeObjectURL(url);
      made.current.delete(url);
      dropped.current.delete(url);
    });
  });

  function drop(urls: string[]) {
    if (urls.length === 0) return;
    urls.forEach((url) => dropped.current.add(url));
    setTries((current) => {
      const next = new Map(current);
      urls.forEach((url) => next.delete(url));
      return next;
    });
  }

  async function add(file: File): Promise<string> {
    const blob = await shrinkPhoto(file);
    const url = URL.createObjectURL(blob);
    made.current.add(url);
    setTries((current) => new Map(current).set(url, blob));
    return url;
  }

  const used = localPhotosOf(state.values);
  const mine = [
    ...photoPathsOf(saved.values).map((value) => ({
      value,
      removable: false,
    })),
    ...[...tries.keys()].map((value) => ({
      value,
      removable: !used.includes(value),
    })),
  ];

  function remove(value: string) {
    if (mine.some((photo) => photo.value === value && photo.removable))
      drop([value]);
  }

  /** Uploads each photo `values` uses once; answers each `blob:` URL's stored path. */
  async function prepare(
    eventId: string,
    values: ModularState["values"],
  ): Promise<Map<string, string>> {
    const swap = new Map<string, string>();
    for (const url of localPhotosOf(values)) {
      const blob = tries.get(url);
      if (!blob) throw new UploadRefused("invalid");
      swap.set(url, await uploadPhoto(eventId, blob));
    }
    return swap;
  }

  /**
   * After a save: `current` with the uploaded photos' paths in place, and
   * the uploaded tries dropped (now saved photos). Unused tries stay in the
   * row until the host leaves the editor.
   */
  function settle(
    swap: ReadonlyMap<string, string>,
    current: ModularState,
  ): ModularState {
    const next = { ...current, values: replacePhotos(current.values, swap) };
    drop([...tries.keys()].filter((url) => swap.has(url)));
    return next;
  }

  return { tries, add, mine, remove, prepare, settle };
}

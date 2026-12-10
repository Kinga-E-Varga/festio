"use client";

import { createContext, useContext } from "react";

/** The Content tab's photo fields: how a picked photo becomes a value, and the host's photos so far. */
export interface Photos {
  /** The value to put in the field, or throws `PhotoError` (`SampleUploadError` on the dev preview). */
  add: (photo: File) => Promise<string>;
  /** The "Photos to choose from" row: the saved card's photos (stored and samples), then this session's tries. */
  mine: { value: string; removable: boolean }[];
  remove: (value: string) => void;
  /** The signed-out preview: the photos stay on this device, said under the row. */
  onDevice: boolean;
}

/** Given by `ModularEditor`; without it "Upload photo" stays off. */
export const PhotosContext = createContext<Photos | null>(null);

export function usePhotos(): Photos | null {
  return useContext(PhotosContext);
}

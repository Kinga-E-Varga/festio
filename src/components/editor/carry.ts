"use client";

import { useEffect, useState } from "react";
import type { StoredQuestion } from "@/db/schemas/event";
import type { KeptInvitation } from "@/db/schemas/invitation";
import type { UnsavedCard } from "@/components/invitation/useInvitationSave";
import { uploadPhoto } from "@/components/modular/upload-photos";
import type { Language } from "@/lib/language";
import { localPhotosOf, replacePhotos } from "@/lib/photos";

type Kind = UnsavedCard["kind"];

/** One type's card as the host left it at a switch, unsaved. */
export interface CarriedCard {
  templateId: string;
  card: UnsavedCard;
  /** Its photos not saved yet, by the `blob:` URL its values hold. */
  photos: ReadonlyMap<string, Blob>;
  /** A simple invitation's words its host changed from the template's samples: what goes to another simple template. */
  own?: Record<string, string>;
}

/** What a made event's switch of type carries to the other editor, until Save. */
export interface Carried {
  language: Language;
  questions: StoredQuestion[];
  cards: Partial<Record<Kind, CarriedCard>>;
}

/*
 * In memory: a switch is a navigation inside the page, so this lives on;
 * a reload starts afresh (its unsaved changes were warned about).
 */
const carried = new Map<string, Carried>();

/** A switch away from `kind`: what goes on, and that type's card if the host changed it. */
export function carryAway(
  eventId: string,
  kind: Kind,
  next: { language: Language; questions: StoredQuestion[] },
  card: CarriedCard | null,
): void {
  const cards = { ...carried.get(eventId)?.cards };
  if (card) cards[kind] = card;
  else delete cards[kind];
  carried.set(eventId, { ...next, cards });
}

/** What an editor opened by a switch takes up; nothing when it was opened afresh. */
export function carriedFor(
  eventId: string | undefined,
  switched: boolean,
): Carried | undefined {
  return eventId && switched ? carried.get(eventId) : undefined;
}

/** Saved, or the editor opened afresh: nothing is carried any more. */
export function forgetCarried(eventId: string): void {
  carried.delete(eventId);
}

/**
 * A carried card's photos as fresh `blob:` URLs (the editor it was in let
 * its own go), its values pointing at them. Made once per card.
 */
const restored = new WeakMap<
  CarriedCard,
  { card: UnsavedCard; photos: Map<string, Blob> }
>();
export function restoreCard(entry: CarriedCard): {
  card: UnsavedCard;
  photos: Map<string, Blob>;
} {
  const done = restored.get(entry);
  if (done) return done;
  const swap = new Map<string, string>();
  const photos = new Map<string, Blob>();
  entry.photos.forEach((blob, url) => {
    const fresh = URL.createObjectURL(blob);
    swap.set(url, fresh);
    photos.set(fresh, blob);
  });
  const card = {
    ...entry.card,
    values: replacePhotos(entry.card.values, swap),
  } as UnsavedCard;
  const result = { card, photos };
  restored.set(entry, result);
  return result;
}

/** The other type's carried card, as Save sends it: its photos uploaded first. */
export async function keptToSend(
  eventId: string,
  kind: Kind,
): Promise<KeptInvitation | undefined> {
  const other =
    carried.get(eventId)?.cards[kind === "simple" ? "modular" : "simple"];
  if (!other) return undefined;
  const swap = new Map<string, string>();
  for (const url of localPhotosOf(other.card.values)) {
    const blob = other.photos.get(url);
    if (blob) swap.set(url, await uploadPhoto(eventId, blob));
  }
  return {
    templateId: other.templateId,
    card: {
      ...other.card,
      values: replacePhotos(other.card.values, swap),
    } as KeptInvitation["card"],
  };
}

/** Whether a switch left the other type changed and unsaved. */
export function otherCarried(eventId: string | undefined, kind: Kind): boolean {
  if (!eventId) return false;
  const cards = carried.get(eventId)?.cards;
  return Boolean(cards?.[kind === "simple" ? "modular" : "simple"]);
}

/**
 * An editor's share of a switch: what it was opened with (`carry`, read
 * once), and whether the other type waits unsaved (`otherUnsaved`, off
 * once saved). Opened afresh, anything left from an earlier switch goes.
 */
export function useCarried(
  eventId: string | undefined,
  switched: boolean,
  kind: Kind,
) {
  const [carry] = useState(() => carriedFor(eventId, switched));
  const [otherUnsaved, setOtherUnsaved] = useState(
    () => switched && otherCarried(eventId, kind),
  );
  useEffect(() => {
    if (eventId && !switched) forgetCarried(eventId);
  }, [eventId, switched]);
  return {
    carry,
    mine: carry?.cards[kind],
    otherUnsaved,
    onSaved: () => setOtherUnsaved(false),
  };
}

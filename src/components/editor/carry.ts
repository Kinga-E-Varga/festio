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
  /** The language its words are in: the other editor may change the invitation's since. */
  language: Language;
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
  /** A template was picked for the next editor; else the host came by Back, to the work as it was left. */
  picked?: true;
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
  next: Omit<Carried, "cards">,
  card: CarriedCard | null,
): void {
  const cards = { ...carried.get(eventId)?.cards };
  if (card) cards[kind] = card;
  else delete cards[kind];
  carried.set(eventId, { ...next, cards });
}

/** Saved, or the invitation's page left: nothing is carried any more. */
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
    language: other.language,
    card: {
      ...other.card,
      values: replacePhotos(other.card.values, swap),
    } as KeptInvitation["card"],
  };
}

/** Whether a switch left the other type changed and unsaved. */
function otherCarried(eventId: string | undefined, kind: Kind): boolean {
  if (!eventId) return false;
  const cards = carried.get(eventId)?.cards;
  return Boolean(cards?.[kind === "simple" ? "modular" : "simple"]);
}

/**
 * An editor's share of a switch: what the other one handed on (`carry`, read
 * once), and whether the other type waits unsaved (`otherUnsaved`, off
 * once saved). Reached by a pick or by the browser's Back alike. The picked
 * template goes from the address at once, so a reload opens the invitation
 * as saved; leaving the page drops what is carried.
 */
export function useCarried(eventId: string | undefined, kind: Kind) {
  const [carry] = useState(() => (eventId ? carried.get(eventId) : undefined));
  const [otherUnsaved, setOtherUnsaved] = useState(() =>
    otherCarried(eventId, kind),
  );
  useEffect(() => {
    if (!eventId) return;
    const page = window.location.pathname;
    if (window.location.search) window.history.replaceState(null, "", page);
    return () => {
      /* After the address has moved on: still this page after a switch, another one once left. */
      window.setTimeout(() => {
        if (window.location.pathname !== page) forgetCarried(eventId);
      });
    };
  }, [eventId]);
  return {
    carry,
    mine: carry?.cards[kind],
    otherUnsaved,
    onSaved: () => setOtherUnsaved(false),
  };
}

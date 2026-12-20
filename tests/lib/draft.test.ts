import { expect, test } from "vitest";
import {
  dateAllowed,
  detailsComplete,
  draftStep,
  fromDraftPhotos,
  openDraft,
  ownValues,
  toDraftPhotos,
} from "@/lib/draft";
import type { Draft, DraftDetails } from "@/types/draft";

const DONE: DraftDetails = {
  title: "Maria 30",
  slug: "maria-30",
  expectedGuests: 80,
};

function draft(overrides: Partial<Draft> = {}): Draft {
  return {
    id: "d1",
    date: "2030-05-01",
    language: "en",
    templateId: "wolf-dance",
    card: { kind: "simple", values: {}, envelope: true, opening: "slide" },
    questions: [],
    photos: {},
    details: DONE,
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

test("step: invitation → details → checkout", () => {
  const free = { package: "free" as const };
  expect(draftStep(null, free, false)).toBe("invitation");
  /* The editor's first card not answered yet: no date. */
  expect(draftStep(draft({ date: "" }), free, true)).toBe("invitation");
  expect(draftStep(draft({ templateId: null, card: null }), null, true)).toBe(
    "invitation",
  );
  expect(draftStep(draft({ card: null }), free, true)).toBe("invitation");
  expect(draftStep(draft(), null, true)).toBe("invitation");
  expect(draftStep(draft(), free, false)).toBe("details");
  expect(
    draftStep(
      draft({ details: { ...DONE, slug: "" }, invitationDone: true }),
      free,
      true,
    ),
  ).toBe("details");
  expect(draftStep(draft({ details: DONE }), free, true)).toBe("checkout");
});

test("date: after today on the event's clock", () => {
  const now = new Date("2029-01-10T23:30:00Z");
  expect(dateAllowed("2029-01-11", "Europe/Bucharest", now)).toBe(false);
  expect(dateAllowed("2029-01-12", "Europe/Bucharest", now)).toBe(true);
  expect(dateAllowed("2029-01-11", "America/New_York", now)).toBe(true);
  expect(dateAllowed("2029-02-30", "Europe/Bucharest", now)).toBe(false);
});

test("details: each limit", () => {
  expect(detailsComplete(DONE)).toBe(true);
  expect(detailsComplete({ ...DONE, title: "  " })).toBe(false);
  expect(detailsComplete({ ...DONE, expectedGuests: 601 })).toBe(false);
  expect(detailsComplete({ ...DONE, expectedGuests: null })).toBe(false);
  expect(detailsComplete({ ...DONE, slug: "Maria 30" })).toBe(false);
});

test("photos swap both ways and leave other strings", () => {
  const values = {
    cover: { photo: "blob:x1", kicker: "Hi" },
    story: { items: [{ photo: "blob:x2" }] },
  };
  const stored = toDraftPhotos(
    values,
    new Map([
      ["blob:x1", "a"],
      ["blob:x2", "b"],
    ]),
  );
  expect(stored).toEqual({
    cover: { photo: "draft-photo:a", kicker: "Hi" },
    story: { items: [{ photo: "draft-photo:b" }] },
  });
  expect(
    fromDraftPhotos(
      stored,
      new Map([
        ["a", "blob:y1"],
        ["b", "blob:y2"],
      ]),
    ),
  ).toEqual({
    cover: { photo: "blob:y1", kicker: "Hi" },
    story: { items: [{ photo: "blob:y2" }] },
  });
});

test("open draft: the newest one whose name, link and guests aren't done", () => {
  const unfinished = { ...DONE, slug: "" };
  const old = draft({ id: "old", details: unfinished, updatedAt: 10 });
  const newest = draft({ id: "newest", details: unfinished, updatedAt: 30 });
  const inCart = draft({ id: "cart", updatedAt: 50 });
  const { open, stale } = openDraft([old, inCart, newest]);
  expect(open?.id).toBe("newest");
  expect(stale.map(({ id }) => id)).toEqual(["old"]);
});

test("open draft: none when every draft is in the cart", () => {
  expect(openDraft([draft()])).toEqual({ open: null, stale: [] });
  expect(openDraft([])).toEqual({ open: null, stale: [] });
});

test("open draft: one made at a stopped checkout is never stale", () => {
  const made = draft({ id: "made", eventId: "e1", updatedAt: 5 });
  const open = draft({ id: "open", details: { ...DONE, title: "" } });
  expect(openDraft([made, open])).toEqual({ open, stale: [] });
});

test("own values: the old template's samples are dropped, the host's words kept", () => {
  const samples = { names: "Anna & Mark", place: "Villa Rosa", note: "" };
  const values = {
    names: "Maria & Dan",
    place: "Villa Rosa",
    note: "",
    extra: "Hi",
  };
  expect(ownValues(values, samples)).toEqual({
    names: "Maria & Dan",
    extra: "Hi",
  });
});

test("step: the invitation stays open until its Continue, unless the details are done", () => {
  const free = { package: "free" as const };
  const unfinished = { ...DONE, title: "" };
  expect(draftStep(draft({ details: unfinished }), free, true)).toBe(
    "invitation",
  );
  expect(
    draftStep(draft({ details: unfinished, invitationDone: true }), free, true),
  ).toBe("details");
  /* An event already in the cart, from before the Continue: on to checkout. */
  expect(draftStep(draft(), free, true)).toBe("checkout");
});

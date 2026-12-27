import { expect, test } from "vitest";
import { keptPhotos, ownCard, withKept } from "@/lib/draft";
import type { Draft } from "@/types/draft";

const CARD = {
  kind: "simple" as const,
  values: { names: "Ana" },
  envelope: false,
  opening: "slide" as const,
};
const SITE = {
  kind: "modular" as const,
  palette: "p1",
  fontPair: "f1",
  pattern: null,
  corners: "round",
  envelope: true,
  sections: [],
  values: { cover: { photo: "draft-photo:k1", names: "Ana & Bo" } },
} as unknown as NonNullable<Draft["card"]>;

function draft(overrides: Partial<Draft> = {}): Draft {
  return {
    id: "d1",
    date: "2030-05-01",
    language: "en",
    templateId: "wolf-dance",
    card: CARD,
    questions: [],
    photos: {},
    details: { title: "", slug: "", expectedGuests: null },
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

test("moving to the other type keeps the work of the one left", () => {
  const kept = withKept(draft(), SITE);
  expect(kept).toEqual({
    simple: { templateId: "wolf-dance", card: CARD, language: "en" },
  });
});

test("staying on the same type keeps nothing new", () => {
  expect(withKept(draft(), { ...CARD, values: {} })).toBeUndefined();
  const before = { modular: { templateId: "olive-garden", card: SITE } };
  expect(withKept(draft({ kept: before }), CARD)).toEqual(before);
});

test("returning to a kept type takes it out of the kept ones", () => {
  const onSite = draft({
    templateId: "olive-garden",
    card: SITE,
    kept: { simple: { templateId: "wolf-dance", card: CARD } },
  });
  expect(withKept(onSite, CARD)).toEqual({
    modular: { templateId: "olive-garden", card: SITE, language: "en" },
  });
});

test("a type opened again starts from its own work, else the kept one", () => {
  const onSite = draft({
    templateId: "olive-garden",
    card: SITE,
    kept: { simple: { templateId: "wolf-dance", card: CARD } },
  });
  expect(ownCard(onSite, "modular")).toEqual({
    templateId: "olive-garden",
    card: SITE,
    language: "en",
  });
  expect(ownCard(onSite, "simple")).toEqual({
    templateId: "wolf-dance",
    card: CARD,
  });
  expect(ownCard(draft({ kept: undefined }), "modular")).toBeNull();
});

test("the kept modular invitation's photos stay; others go", () => {
  const photos = { k1: new Blob(["a"]), k2: new Blob(["b"]) };
  const kept = { modular: { templateId: "olive-garden", card: SITE } };
  expect(Object.keys(keptPhotos(photos, kept))).toEqual(["k1"]);
  expect(keptPhotos(photos, undefined)).toEqual({});
});

test("a kept card remembers the language it was left in, through a later change", () => {
  const left = withKept(draft({ language: "hu" }), SITE);
  expect(left?.simple?.language).toBe("hu");
  const later = draft({
    language: "ro",
    templateId: "olive-garden",
    card: SITE,
    kept: left,
  });
  expect(ownCard(later, "simple")?.language).toBe("hu");
  expect(ownCard(later, "modular")?.language).toBe("ro");
});

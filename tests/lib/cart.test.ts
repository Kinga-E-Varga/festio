import { expect, test } from "vitest";
import { cartPackages, cartTotal, draftReady, type CartItem } from "@/lib/cart";
import type { Draft } from "@/types/draft";

function draft(overrides: Partial<Draft> = {}): Draft {
  return {
    id: "d1",
    date: "2030-05-01",
    language: "en",
    templateId: "wolf-dance",
    card: { kind: "simple", values: {}, envelope: true, opening: "slide" },
    questions: [],
    photos: {},
    details: { title: "Maria 30", slug: "maria-30", expectedGuests: 80 },
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

function item(overrides: Partial<CartItem> & { id: string }): CartItem {
  return { templatePackage: "free", readyAt: 0, made: false, ...overrides };
}

test("ready: a template, an invitation and complete details", () => {
  expect(draftReady(draft())).toBe(true);
  expect(draftReady(draft({ card: null }))).toBe(false);
  expect(draftReady(draft({ templateId: null }))).toBe(false);
  expect(
    draftReady(
      draft({ details: { title: "Maria 30", slug: "", expectedGuests: 80 } }),
    ),
  ).toBe(false);
  expect(
    draftReady(
      draft({
        details: { title: "Maria 30", slug: "maria-30", expectedGuests: null },
      }),
    ),
  ).toBe(false);
});

test("one event on a free template, the free event unused: Free", () => {
  expect(cartPackages([item({ id: "a" })], true)).toEqual({ a: "free" });
});

test("two on free templates: the first to reach the cart is Free, the other Standard", () => {
  expect(
    cartPackages(
      [item({ id: "late", readyAt: 200 }), item({ id: "early", readyAt: 100 })],
      true,
    ),
  ).toEqual({ early: "free", late: "standard" });
});

test("the year's free event used: every free template is Standard", () => {
  expect(
    cartPackages(
      [item({ id: "a", readyAt: 1 }), item({ id: "b", readyAt: 2 })],
      false,
    ),
  ).toEqual({ a: "standard", b: "standard" });
});

test("paid templates keep their package and never take the free slot", () => {
  expect(
    cartPackages(
      [
        item({ id: "signature", templatePackage: "signature", readyAt: 1 }),
        item({ id: "standard", templatePackage: "standard", readyAt: 2 }),
        item({ id: "free", readyAt: 3 }),
      ],
      true,
    ),
  ).toEqual({ signature: "signature", standard: "standard", free: "free" });
});

test("an event already made at a stopped checkout keeps Free and holds the slot", () => {
  /* Its making marked the account, so the server says the free event is used. */
  expect(
    cartPackages(
      [
        item({ id: "made", readyAt: 5, made: true }),
        item({ id: "other", readyAt: 1 }),
      ],
      false,
    ),
  ).toEqual({ made: "free", other: "standard" });
});

test("the total adds each package's price", () => {
  expect(cartTotal(["free", "standard", "signature"])).toBe(300);
  expect(cartTotal(["free"])).toBe(0);
  expect(cartTotal([])).toBe(0);
});

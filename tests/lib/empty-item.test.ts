import { expect, test } from "vitest";
import { emptyItem } from "@/modular/fields";
import { LABELS } from "@/modular/labels";

test("a new item's icon field starts with the default icon, the rest empty", () => {
  const item = emptyItem([
    { id: "title", label: LABELS.title, type: "text", maxLength: 60 },
    { id: "icon", label: LABELS.icon, type: "icon", maxLength: 20 },
  ]);
  expect(item.title).toBe("");
  expect(item.icon).toBe("sparkle");
});

const VENUE = [
  { id: "venue", label: LABELS.title, type: "text" as const, maxLength: 60 },
  { id: "photo", label: LABELS.photo, type: "image" as const, maxLength: 300 },
];
const SAMPLES = [
  { venue: "Town hall", photo: "/modular/samples/townhall.jpg" },
  { venue: "Church", photo: "/modular/samples/church.jpg" },
  { venue: "Venue", photo: "/modular/samples/venue.jpg" },
];

test("a new item's photo is the first sample photo no item uses", () => {
  expect(emptyItem(VENUE, [], SAMPLES).photo).toBe(
    "/modular/samples/townhall.jpg",
  );
  expect(
    emptyItem(VENUE, [{ photo: "/modular/samples/townhall.jpg" }], SAMPLES)
      .photo,
  ).toBe("/modular/samples/church.jpg");
  /* The first venue deleted: the others keep church and venue, so the new one gets the town hall. */
  expect(
    emptyItem(
      VENUE,
      [
        { photo: "/modular/samples/church.jpg" },
        { photo: "/modular/samples/venue.jpg" },
      ],
      SAMPLES,
    ).photo,
  ).toBe("/modular/samples/townhall.jpg");
  /* Only photos take a sample: other fields start empty. */
  expect(emptyItem(VENUE, [], SAMPLES).venue).toBe("");
});

test("a new item's photo is empty when every sample is used, or there are none", () => {
  expect(
    emptyItem(
      VENUE,
      SAMPLES.map(({ photo }) => ({ photo })),
      SAMPLES,
    ).photo,
  ).toBe("");
  expect(emptyItem(VENUE).photo).toBe("");
});

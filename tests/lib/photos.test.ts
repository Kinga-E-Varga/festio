import { expect, test } from "vitest";
import {
  isPhotoPath,
  localPhotosOf,
  photoPathsOf,
  replacePhotos,
} from "@/lib/photos";
import { imageSrc } from "@/modular/content";

const U = "0f8fad5b-d9cb-469f-a165-70867728950e";

test("isPhotoPath: only events/<id>/<uuid>", () => {
  expect(isPhotoPath(`events/e1/${U}`)).toBe(true);
  expect(isPhotoPath(`events/e1/${U}.webp`)).toBe(false);
  expect(isPhotoPath(`events/e1/notes`)).toBe(false);
  expect(isPhotoPath(`events//${U}`)).toBe(false);
  expect(isPhotoPath(`events/a/b/${U}`)).toBe(false);
  expect(isPhotoPath(`see events/e1/${U}`)).toBe(false);
  expect(isPhotoPath(`events/e1/${U.toUpperCase()}`)).toBe(false);
});

test("photoPathsOf walks sections, lists and groups, distinct", () => {
  const values = {
    cover: { photo: `events/e1/${U}`, title: "events/e1/notes" },
    location: {
      venues: [
        { photo: `events/e1/${U}` },
        { photo: "/modular/samples/a.webp" },
      ],
    },
    story: { on: true },
  };
  expect(photoPathsOf(values)).toEqual([`events/e1/${U}`]);
});

test("localPhotosOf: distinct blob values", () => {
  expect(
    localPhotosOf({
      a: { p: "blob:x/1" },
      b: [{ p: "blob:x/1" }, { p: "blob:x/2" }],
    }),
  ).toEqual(["blob:x/1", "blob:x/2"]);
});

test("replacePhotos swaps every occurrence and leaves the rest", () => {
  const swap = new Map([["blob:x/1", `events/e1/${U}`]]);
  expect(
    replacePhotos(
      {
        a: { p: "blob:x/1", t: "hi" },
        b: [{ p: "blob:x/1" }, { p: "blob:x/9" }],
      },
      swap,
    ),
  ).toEqual({
    a: { p: `events/e1/${U}`, t: "hi" },
    b: [{ p: `events/e1/${U}` }, { p: "blob:x/9" }],
  });
});

test("imageSrc: samples, stored photos, blob tries; nothing else", () => {
  expect(imageSrc("/modular/samples/a.webp")).toBe("/modular/samples/a.webp");
  expect(imageSrc(`events/e1/${U}`)).toBe(`/api/photos/e1/${U}`);
  expect(imageSrc("blob:http://localhost:3000/x")).toBe(
    "blob:http://localhost:3000/x",
  );
  expect(imageSrc("//evil.test/a.webp")).toBeNull();
  expect(imageSrc("https://evil.test/a.webp")).toBeNull();
  expect(imageSrc("events/e1/notes")).toBeNull();
});

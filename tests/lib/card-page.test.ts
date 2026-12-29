import { expect, test, vi } from "vitest";

/* The font pairs load their faces through `next/font`, which only runs in Next. */
vi.mock("@/lib/fonts", () => ({
  fonts: new Proxy({}, { get: () => ({ variable: "", style: {} }) }),
}));

import { cardPage } from "@/components/print/card-page";
import { startConcertina, type PaperContent } from "@/lib/concertina";

/* What a Signature card's pages print, for the print page's preview and the PDF alike. */

const CONTENT: PaperContent = {
  text: "Join us",
  location: {
    heading: "Where",
    places: [{ label: "Party", venue: "Hall", address: "Main St 1" }],
  },
  schedule: {
    heading: "When",
    days: [{ date: "", items: [{ id: "cake", time: "15:00", title: "Cake" }] }],
  },
  notes: [],
  nextNote: null,
  swatches: null,
  reply: { heading: "Coming?" },
  contact: {
    heading: "Call",
    people: [{ id: "ana", role: "", name: "Ana", reach: "0700" }],
  },
};
const START = startConcertina(CONTENT);
const WAY = { link: "ana.festio.eu", qr: { size: 1, path: "" } };
const pageOf = (settings: Partial<typeof START>) =>
  cardPage({ ...START, ...settings }, CONTENT, "en", "2027-06-12", WAY);

test("with the schedule on the card, no location prints a start time", () => {
  expect(pageOf({ third: "schedule" }).times).toEqual([]);
});

test("a location without its start time prints without one", () => {
  expect(pageOf({ third: "location", times: [] }).times).toEqual([
    { time: "", date: "" },
  ]);
});

test("with every contact left off, no contact prints", () => {
  expect(pageOf({ hiddenPeople: ["ana"] }).content.contact).toBeNull();
});

test("the host's words, titles and the way to the invitation are on it", () => {
  const page = pageOf({ text: "Come along", replyTitle: "Well?" });
  expect(page).toMatchObject({
    text: "Come along",
    replyTitle: "Well?",
    locationTitle: "Where",
    link: "ana.festio.eu",
  });
});

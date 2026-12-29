import { expect, test } from "vitest";
import { defaultNoteDate } from "@/lib/event";

/* The day a simple printable's second line asks to reply before: when the reply form closes, on the event's own clock. */

test("without a close time of the host's, the day before the event", () => {
  expect(defaultNoteDate({ date: "2027-06-12" }, "en")).toBe("11 June 2027");
});

test("the host's own close time, its day", () => {
  const event = { date: "2027-06-12", repliesCloseAt: "2027-06-02T18:00" };
  expect(defaultNoteDate(event, "en")).toBe("2 June 2027");
});

test("in the invitation's language", () => {
  expect(defaultNoteDate({ date: "2027-06-12" }, "ro")).toBe("11 iunie 2027");
  expect(defaultNoteDate({ date: "2027-06-12" }, "hu")).toBe(
    "2027. június 11.",
  );
});

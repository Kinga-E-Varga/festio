import { expect, test } from "vitest";
import { paperPass, passOpens } from "@/db/secret";

/* The signed pass that opens one event's paper page to the PDF service, for two minutes (`PAPER_PASS_SECONDS`). */

const NOW = new Date("2027-03-01T10:00:00Z");

test("a pass opens its own event for two minutes", () => {
  const pass = paperPass("one", NOW);
  expect(passOpens(pass, "one", new Date("2027-03-01T10:01:59Z"))).toBe(true);
  expect(passOpens(pass, "one", new Date("2027-03-01T10:02:01Z"))).toBe(false);
  expect(passOpens(pass, "two", NOW)).toBe(false);
});

test("a pass with its expiry changed, or none, opens nothing", () => {
  const signed = paperPass("one", NOW).split(".")[1];
  expect(passOpens(`9999999999999.${signed}`, "one", NOW)).toBe(false);
  for (const bad of [undefined, "", ".", "abc", "NaN.x"]) {
    expect(passOpens(bad, "one", NOW)).toBe(false);
  }
});

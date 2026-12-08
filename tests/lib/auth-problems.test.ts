import { expect, test } from "vitest";
import { linkProblemOf, problemOf } from "@/lib/auth-problems";

/* An email's link that can't be used any more reads as expired, whichever way Firebase says it. */

test("a used or broken email link is expired", () => {
  expect(problemOf({ code: "auth/invalid-action-code" })).toBe("expired");
});

test("an expired email link is expired", () => {
  expect(problemOf({ code: "auth/expired-action-code" })).toBe("expired");
});

test("an unknown error is a plain failure", () => {
  expect(problemOf({ code: "auth/something-new" })).toBe("failed");
});

test("on an email link, a deleted account reads as a link that can't be used", () => {
  expect(linkProblemOf({ code: "auth/user-not-found" })).toBe("expired");
});

test("on an email link, a disabled account reads as a link that can't be used", () => {
  expect(linkProblemOf({ code: "auth/user-disabled" })).toBe("expired");
});

test("on an email link, being offline is still offline", () => {
  expect(linkProblemOf({ code: "auth/network-request-failed" })).toBe(
    "offline",
  );
});

test("at sign-in, an unknown account is still a wrong login", () => {
  expect(problemOf({ code: "auth/user-not-found" })).toBe("wrongLogin");
});

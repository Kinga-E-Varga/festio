import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

/*
 * The Cloud Functions bundle runs on `functions/`'s own firebase-admin, while
 * the app and the tests use the root's: one upgraded without the other would
 * ship code the tests never ran.
 */

function firebaseAdmin(path: string): string | undefined {
  const pkg = JSON.parse(readFileSync(path, "utf8")) as {
    dependencies?: Record<string, string>;
  };
  return pkg.dependencies?.["firebase-admin"];
}

test("the functions use the same firebase-admin as the app", () => {
  const app = firebaseAdmin("package.json");
  expect(app).toBeDefined();
  expect(firebaseAdmin("functions/package.json")).toBe(app);
});

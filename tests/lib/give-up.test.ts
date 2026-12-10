import { expect, test } from "vitest";
import { giveUpAfter } from "@/lib/give-up";

const after = <T>(ms: number, value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

test("work that finishes in time is done", async () => {
  expect(await giveUpAfter(after(10, "x"), 1000)).toBe("done");
});

test("work that never settles is given up on at the limit, not later", async () => {
  const start = Date.now();
  expect(await giveUpAfter(new Promise(() => {}), 50)).toBe("gaveUp");
  expect(Date.now() - start).toBeLessThan(500);
});

test("work that fails in time fails", async () => {
  await expect(
    giveUpAfter(Promise.reject(new Error("broken")), 1000),
  ).rejects.toThrow("broken");
});

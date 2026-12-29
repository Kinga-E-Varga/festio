import { expect, test } from "vitest";
import { countHostSave } from "@/db/writes/rate-limit";
import { HOUR_MS } from "@/lib/event";
import { newId } from "@/lib/id";
import { NOW } from "../helpers/events";

/* 20 exported PDFs an hour per account (`EXPORT_LIMIT_PER_HOUR`), counted apart from saves. */

test("the 21st export in an hour is refused; saves and the next hour are not", async () => {
  const host = newId();
  for (let at = 0; at < 20; at++) {
    expect(await countHostSave(host, NOW, "export")).toBe("ok");
  }
  expect(await countHostSave(host, NOW, "export")).toBe("tooMany");

  expect(await countHostSave(host, NOW)).toBe("ok");
  const nextHour = new Date(NOW.getTime() + HOUR_MS);
  expect(await countHostSave(host, nextHour, "export")).toBe("ok");
});

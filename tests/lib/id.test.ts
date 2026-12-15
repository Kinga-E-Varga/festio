import { describe, expect, it } from "vitest";
import { isUuid, newId } from "@/lib/id";

describe("isUuid", () => {
  it("takes a lower-case UUID v4", () => {
    expect(isUuid("3f2b8c1e-9a4d-4e7f-b123-0c9d8e7f6a5b")).toBe(true);
  });

  it("takes what newId makes", () => {
    expect(isUuid(newId())).toBe(true);
  });

  it("refuses upper case, another version, a bad variant, or anything around it", () => {
    expect(isUuid("3F2B8C1E-9A4D-4E7F-B123-0C9D8E7F6A5B")).toBe(false);
    expect(isUuid("3f2b8c1e-9a4d-1e7f-b123-0c9d8e7f6a5b")).toBe(false);
    expect(isUuid("3f2b8c1e-9a4d-4e7f-c123-0c9d8e7f6a5b")).toBe(false);
    expect(isUuid("x3f2b8c1e-9a4d-4e7f-b123-0c9d8e7f6a5b")).toBe(false);
    expect(isUuid("events/3f2b8c1e-9a4d-4e7f-b123-0c9d8e7f6a5b")).toBe(false);
    expect(isUuid("")).toBe(false);
  });
});

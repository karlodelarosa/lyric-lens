import { describe, it, expect } from "vitest";
import {
  getPostLoginDestination,
  safeAppDestination,
} from "../frontend/lib/navigation";
import { getTouchReorderIndex } from "../src/app/lib/touchSectionReorder";
describe("device-aware login landing", () => {
  it("defaults to the shared song library on mobile and Dashboard on desktop", () => {
    expect(getPostLoginDestination(true, null)).toBe("/songs");
    expect(getPostLoginDestination(false, null)).toBe("/");
  });
  it("preserves direct page URLs, including query strings, on either device", () => {
    expect(getPostLoginDestination(true, "/songs/song-a/edit")).toBe(
      "/songs/song-a/edit",
    );
    expect(
      getPostLoginDestination(false, "/songs?q=praise&preview=song-a"),
    ).toBe("/songs?q=praise&preview=song-a");
    expect(getPostLoginDestination(true, "/service-flows")).toBe(
      "/service-flows",
    );
  });
  it("rejects external destinations and authentication loops", () => {
    for (const path of [
      "//evil.test",
      "https://evil.test",
      "/\\evil.test",
      "/%2f%2fevil.test",
      "/login",
      "/api/auth/logout",
      "/songs\n",
    ])
      expect(safeAppDestination(path)).toBeNull();
  });
});
describe("touch section reordering", () => {
  const rows = [
    { top: 0, bottom: 60 },
    { top: 60, bottom: 120 },
    { top: 120, bottom: 180 },
  ];
  it("reorders only after crossing the neighboring row midpoint", () => {
    expect(getTouchReorderIndex(70, rows, 0)).toBe(0);
    expect(getTouchReorderIndex(100, rows, 0)).toBe(1);
    expect(getTouchReorderIndex(110, rows, 2)).toBe(2);
    expect(getTouchReorderIndex(80, rows, 2)).toBe(1);
  });
  it("handles the start and end of the list without invalid positions", () => {
    expect(getTouchReorderIndex(-5, rows, 1)).toBe(0);
    expect(getTouchReorderIndex(200, rows, 1)).toBe(2);
    expect(getTouchReorderIndex(50, [], 0)).toBe(0);
  });
});

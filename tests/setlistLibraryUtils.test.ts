import { describe, expect, it } from "vitest";
import { sortSetlistSummaries } from "../src/app/lib/setlistLibraryUtils";
const setlists = [
  { id: "old", name: "Zulu", updatedAt: "2026-11-01" },
  { id: "new", name: "Alpha", updatedAt: "2026-12-13" },
  { id: "none", name: "Beta", updatedAt: null },
];
describe("setlist sorting", () => {
  it("sorts newest or oldest first and leaves undated entries last", () => {
    expect(
      sortSetlistSummaries(setlists, "newest").map((item) => item.id),
    ).toEqual(["new", "old", "none"]);
    expect(
      sortSetlistSummaries(setlists, "oldest").map((item) => item.id),
    ).toEqual(["old", "new", "none"]);
    expect(setlists.map((item) => item.id)).toEqual(["old", "new", "none"]);
  });
  it("sorts by name and tolerates invalid update dates", () => {
    expect(
      sortSetlistSummaries(setlists, "name").map((item) => item.name),
    ).toEqual(["Alpha", "Beta", "Zulu"]);
    expect(
      sortSetlistSummaries(
        [...setlists, { id: "bad", name: "Invalid", updatedAt: "invalid" }],
        "newest",
      ).at(-1)?.id,
    ).toBe("bad");
  });
});

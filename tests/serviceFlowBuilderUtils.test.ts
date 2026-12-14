import { describe, expect, it } from "vitest";
import {
  filterAndSortFlows,
  moveSegment,
} from "../src/app/lib/serviceFlowBuilderUtils";

const flows = [
  {
    id: "a",
    title: "Sunday worship",
    description: "Morning service",
    updatedAt: "2026-12-01",
  },
  {
    id: "b",
    title: "Evening prayer",
    description: "Weekly gathering",
    updatedAt: "2026-12-12",
  },
];
describe("flow list", () => {
  it("searches title and description without case or surrounding-space sensitivity", () => {
    expect(
      filterAndSortFlows(flows, " MORNING ", "updated").map((f) => f.id),
    ).toEqual(["a"]);
    expect(
      filterAndSortFlows(flows, "PRAYER", "updated").map((f) => f.id),
    ).toEqual(["b"]);
  });
  it("sorts by latest update or name without mutating the source", () => {
    expect(filterAndSortFlows(flows, "", "updated").map((f) => f.id)).toEqual([
      "b",
      "a",
    ]);
    expect(filterAndSortFlows(flows, "", "title").map((f) => f.id)).toEqual([
      "b",
      "a",
    ]);
    expect(flows[0].id).toBe("a");
  });
});
describe("service order", () => {
  it("moves a segment in either direction and keeps its identity", () => {
    const items = [{ id: "opening" }, { id: "music" }, { id: "closing" }];
    expect(moveSegment(items, 0, 2).map((s) => s.id)).toEqual([
      "music",
      "closing",
      "opening",
    ]);
    expect(moveSegment(items, 2, 0).map((s) => s.id)).toEqual([
      "closing",
      "opening",
      "music",
    ]);
    expect(items[0].id).toBe("opening");
  });
  it("ignores out-of-range moves", () => {
    expect(moveSegment(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(moveSegment(["a", "b"], 2, 0)).toEqual(["a", "b"]);
  });
});

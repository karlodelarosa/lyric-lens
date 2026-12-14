import { describe, expect, it } from "vitest";
import { getCueScrollDelta } from "../src/app/lib/cueScroll";

describe("cue visibility", () => {
  it("does not move cues that are already visible", () => {
    expect(getCueScrollDelta(150, 230, 100, 500)).toBe(0);
  });
  it("reveals the bottom of the next cue with the smallest scroll", () => {
    expect(getCueScrollDelta(450, 550, 100, 500)).toBe(50);
  });
  it("reveals a previous cue above the visible area", () => {
    expect(getCueScrollDelta(60, 140, 100, 500)).toBe(-40);
  });
  it("aligns an oversized cue to the top instead of chasing its bottom", () => {
    expect(getCueScrollDelta(300, 900, 100, 500)).toBe(200);
    expect(getCueScrollDelta(100, 700, 100, 500)).toBe(0);
  });
});

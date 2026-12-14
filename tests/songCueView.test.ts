import { describe, it, expect, vi } from "vitest";
import {
  readSongCueView,
  getSlideGridColumns,
} from "../src/app/lib/songCueView";
import { createVideoPosterCache } from "../src/app/lib/videoPoster";
describe("song cue view preference and grid", () => {
  it("restores valid view preferences and safely defaults to lyrics", () => {
    expect(readSongCueView({ getItem: () => "slides" })).toBe("slides");
    expect(readSongCueView({ getItem: () => "invalid" })).toBe("lyrics");
    expect(
      readSongCueView({
        getItem: () => {
          throw new Error("Unavailable");
        },
      }),
    ).toBe("lyrics");
  });
  it("uses three columns at typical workspace widths and adapts to narrower and wider panels", () => {
    expect([320, 480, 760, 1200].map(getSlideGridColumns)).toEqual([
      1, 2, 3, 4,
    ]);
  });
});
describe("static video posters", () => {
  it("captures once per URL and shares the still among all cue thumbnails", async () => {
    const capture = vi.fn(async (url: string) => `poster:${url}`);
    const cache = createVideoPosterCache(capture);
    const [first, second] = await Promise.all([
      cache("loop.mp4"),
      cache("loop.mp4"),
    ]);
    expect(first).toBe(second);
    expect(capture).toHaveBeenCalledTimes(1);
  });
  it("handles unavailable frames without rejecting thumbnail rendering", async () => {
    const cache = createVideoPosterCache(async () => {
      throw new Error("Media unavailable");
    });
    expect(await cache("bad.mp4")).toBeNull();
  });
});

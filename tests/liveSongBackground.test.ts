import { describe, it, expect } from "vitest";
import {
  getTakenSongBackground,
  readSessionSongBackgrounds,
  resolveLiveSongBackground,
} from "../src/app/lib/liveSongBackground";
const song = {
  id: "song",
  backgroundVideoUrl: "song.mp4",
  sections: [{ id: "verse", backgroundVideoUrl: "verse.mp4" }],
};
describe("live song backgrounds", () => {
  it("removes explicitly to black, overriding section, song and service backgrounds", () => {
    const taken = getTakenSongBackground(song, "verse", { mode: "black" });
    expect(
      resolveLiveSongBackground({
        songId: "song",
        isLyricsMode: true,
        taken,
        sectionBackgroundVideoUrl: "verse.mp4",
        songBackgroundVideoUrl: "song.mp4",
        liveOverrideUrl: "global.mp4",
      }),
    ).toEqual({ videoUrl: null, black: true });
  });
  it("snapshots defaults on take and restores section priority on reset", () => {
    expect(
      getTakenSongBackground(song, "verse", { mode: "default" }),
    ).toMatchObject({ videoUrl: "verse.mp4", black: false });
    expect(
      getTakenSongBackground(song, "verse", { mode: "video", url: "new.mp4" }),
    ).toMatchObject({ videoUrl: "new.mp4", black: false });
  });
  it("does not leak into other songs or non-lyric segments and respects forced solid output", () => {
    const taken = getTakenSongBackground(song, "verse", {
      mode: "video",
      url: "new.mp4",
    });
    expect(
      resolveLiveSongBackground({
        songId: "other",
        isLyricsMode: true,
        taken,
        songBackgroundVideoUrl: "other.mp4",
      }).videoUrl,
    ).toBe("other.mp4");
    expect(
      resolveLiveSongBackground({
        songId: "song",
        isLyricsMode: false,
        taken,
        liveOverrideUrl: "global.mp4",
      }).videoUrl,
    ).toBe("global.mp4");
    expect(
      resolveLiveSongBackground({
        songId: "song",
        isLyricsMode: true,
        taken,
        forceSolidBackground: true,
      }).videoUrl,
    ).toBeNull();
  });
});

it("restores only valid choices for the current organization session", () => {
  const getItem = (key: string) =>
    key === "live-song-backgrounds:org-a"
      ? JSON.stringify({
          song: { mode: "black" },
          other: { mode: "video", url: "https://cdn.test/loop.mp4" },
          bad: { mode: "video", url: "javascript:bad" },
        })
      : null;
  expect(readSessionSongBackgrounds({ getItem }, "org-a")).toEqual({
    song: { mode: "black" },
    other: { mode: "video", url: "https://cdn.test/loop.mp4" },
  });
  expect(readSessionSongBackgrounds({ getItem }, "org-b")).toEqual({});
  expect(
    readSessionSongBackgrounds({ getItem: () => "{broken" }, "org-a"),
  ).toEqual({});
});

it("keeps a taken default unchanged while a new song default is being saved", () => {
  const taken = getTakenSongBackground(song, "verse", { mode: "default" });
  expect(
    resolveLiveSongBackground({
      songId: "song",
      isLyricsMode: true,
      taken,
      sectionBackgroundVideoUrl: "changed-section.mp4",
      songBackgroundVideoUrl: "new-default.mp4",
    }).videoUrl,
  ).toBe("verse.mp4");
});

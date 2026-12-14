import { describe, expect, it } from "vitest";
import {
  buildWorkspaceCues,
  cueToLivePatch,
  findBroadcastCue,
  getAdjacentCue,
  getSegmentView,
} from "../src/app/lib/presentationWorkspace";
import type { ServiceFlowSegment, Song } from "../src/app/contexts/AppContext";
const segment = (
  id: string,
  kind: ServiceFlowSegment["kind"],
  extra: Partial<ServiceFlowSegment> = {},
): ServiceFlowSegment => ({
  id,
  kind,
  position: 0,
  label: id,
  notes: null,
  setlistId: null,
  setlistName: null,
  songId: null,
  songTitle: null,
  songArtist: null,
  welcomeMedia: null,
  countdownSeconds: null,
  announcements: [],
  ...extra,
});
const song = {
  id: "song",
  title: "Song",
  sections: [
    { id: "verse", type: "verse", lyrics: "Line one\nLine two\nLine three" },
    { id: "chorus", type: "chorus", lyrics: "Chorus" },
  ],
} as Song;
const announcement = {
  id: "notice",
  title: "Notice",
  body: "Body",
  slides: [
    { url: "one.png", type: "image" },
    { url: "two.mp4", type: "video" },
  ],
} as ServiceFlowSegment["announcements"][number];
const segments = [
  segment("welcome", "welcome", {
    welcomeMedia: { url: "welcome.png", type: "image" },
  }),
  segment("music", "music", { setlistId: "list" }),
  segment("notices", "announcements", {
    announcements: [announcement, { ...announcement, id: "text", slides: [] }],
  }),
  segment("single", "song", { songId: "song" }),
  segment("scripture", "cue", {
    label: "Scripture reading",
    notes: "John 3:16\nVerse one\n\nJohn 3:17\nVerse two",
  }),
  segment("custom", "cue", {
    label: "Opening prayer",
    notes: "Assigned content",
  }),
  segment("timer", "countdown", { countdownSeconds: 90 }),
];
const build = (items = segments) =>
  buildWorkspaceCues({
    flowId: "flow",
    segments: items,
    songs: [song],
    setlists: [
      { id: "list", name: "Setlist", songs: ["song"], welcomeSlide: null },
    ],
    useLineChunks: true,
    linesPerSlide: 2,
  });

describe("segment workspace", () => {
  it("builds all supported segment types and preserves announcement and verse order", () => {
    const cues = build();
    expect(
      cues.filter((c) => c.segmentId === "music").map((c) => c.text),
    ).toEqual(["Line one\nLine two", "Line three", "Chorus"]);
    expect(
      cues
        .filter((c) => c.segmentId === "notices")
        .map((c) => c.media?.url ?? c.text),
    ).toEqual(["one.png", "two.mp4", "Body"]);
    expect(
      cues.filter((c) => c.segmentId === "scripture").map((c) => c.text),
    ).toEqual(["Verse one", "Verse two"]);
    expect(new Set(cues.map((c) => c.id)).size).toBe(cues.length);
    expect(getSegmentView(segments[4])).toBe("scripture");
    expect(getSegmentView(segments[5])).toBe("cue");
  });
  it("returns no stale songs or lyrics for empty or nonmusic segments", () => {
    expect(build([segment("empty", "music")])).toEqual([]);
    expect(build([segment("empty", "song", { songId: "missing" })])).toEqual(
      [],
    );
    expect(build([segment("empty", "welcome")])).toEqual([]);
    expect(build([segment("empty", "announcements")])).toEqual([]);
    expect(
      build([segments[2]]).every((c) => c.kind === "announcement" && !c.songId),
    ).toBe(true);
  });
  it("builds unchunked lyrics when chunking is off", () => {
    const cues = buildWorkspaceCues({
      flowId: "flow",
      segments: [segments[3]],
      songs: [song],
      setlists: [],
      useLineChunks: false,
      linesPerSlide: 0,
    });
    expect(cues).toHaveLength(2);
    expect(cues[0].text).toBe(song.sections[0].lyrics);
  });
  it("does not change the live state while browsing or building other segment cues", () => {
    const cues = build();
    const state = {
      ...cueToLivePatch(cues[1]),
      isLive: true,
      blackout: true,
      fontSize: 72,
      manualLyrics: "Manual",
    };
    const before = structuredClone(state);
    build([segments[2]]);
    getAdjacentCue(cues, cues[7].id, 1);
    expect(state).toEqual(before);
  });
  it("transitions every segment type without stale media, lyrics, countdowns or manual text", () => {
    let state: Record<string, unknown> = {
      isLive: true,
      blackout: true,
      fontSize: 72,
      manualLyrics: "Manual",
    };
    for (const cue of build()) {
      state = { ...state, ...cueToLivePatch(cue) };
      expect(findBroadcastCue(build(), state)?.id).toBe(cue.id);
      expect(state.isLive).toBe(true);
      expect(state.blackout).toBe(true);
      expect(state.fontSize).toBe(72);
      expect(state.manualLyrics).toBeNull();
      if (cue.kind !== "lyrics") {
        expect(state.currentSongId).toBeNull();
        expect(state.displayLyrics).toBeNull();
      }
      if (cue.kind !== "announcement")
        expect(state.currentAnnouncementSlides).toEqual([]);
      if (cue.kind !== "countdown") expect(state.countdown).toBeNull();
    }
  });
  it("advances through announcement groups, songs and segment boundaries", () => {
    const cues = build();
    const lastNotice = cues.filter((c) => c.segmentId === "notices").at(-1)!;
    expect(getAdjacentCue(cues, lastNotice.id, 1)?.segmentId).toBe("single");
    expect(getAdjacentCue(cues, cues[0].id, -1)).toBeNull();
    expect(getAdjacentCue(cues, cues.at(-1)!.id, 1)).toBeNull();
    expect(getAdjacentCue(cues, "not-a-cue", 1)).toBeNull();
  });
  it("does not mark manual overrides, another flow, or a quick countdown as a saved live cue", () => {
    const cues = build();
    const state = cueToLivePatch(cues[1]);
    expect(
      findBroadcastCue(cues, { ...state, manualLyrics: "Override" }),
    ).toBeNull();
    expect(
      findBroadcastCue(cues, { ...state, currentServiceFlowId: "other" }),
    ).toBeNull();
    expect(
      findBroadcastCue(cues, {
        ...cueToLivePatch(cues.at(-1)!),
        currentSegmentId: null,
      }),
    ).toBeNull();
  });
  it("arms countdowns without starting or changing output settings", () => {
    const patch = cueToLivePatch(build().at(-1)!);
    expect(patch.countdown).toMatchObject({
      durationSeconds: 90,
      remainingSeconds: 90,
      status: "armed",
      autoAdvance: true,
    });
    expect(patch).not.toHaveProperty("blackout");
    expect(patch).not.toHaveProperty("isLive");
  });
  it("keeps linked welcome media in the same setlist sequence", () => {
    const cues = buildWorkspaceCues({
      flowId: null,
      segments: [segments[1]],
      songs: [song],
      setlists: [
        {
          id: "list",
          name: "Setlist",
          songs: ["song"],
          welcomeSlide: { url: "welcome.png", type: "image" },
        },
      ],
      useLineChunks: true,
      linesPerSlide: 2,
    });
    expect(cues[0].kind).toBe("welcome");
    const state = cueToLivePatch(cues[0]);
    expect(state.currentSetlistId).toBe("list");
    expect(findBroadcastCue(cues, state)?.id).toBe(cues[0].id);
    expect(getAdjacentCue(cues, cues[0].id, 1)?.kind).toBe("lyrics");
  });
  it("resumes legacy standalone setlists without changing the output", () => {
    const cues = buildWorkspaceCues({
      flowId: null,
      segments: [segments[1]],
      songs: [song],
      setlists: [
        { id: "list", name: "Setlist", songs: ["song"], welcomeSlide: null },
      ],
      useLineChunks: true,
      linesPerSlide: 2,
    });
    const state = { ...cueToLivePatch(cues[1]), currentSegmentId: null };
    expect(findBroadcastCue(cues, state)?.id).toBe(cues[1].id);
    expect(state.currentSegmentId).toBeNull();
  });
  it("switches safely between every pair of cue types", () => {
    const cues = build();
    for (const source of cues) {
      for (const target of cues) {
        const state = {
          ...cueToLivePatch(source),
          manualLyrics: "Temporary override",
          blackout: true,
          isLive: true,
          ...cueToLivePatch(target),
        };
        expect(
          findBroadcastCue(cues, state)?.id,
          `${source.id} → ${target.id}`,
        ).toBe(target.id);
        expect(state.blackout).toBe(true);
        expect(state.isLive).toBe(true);
        expect(state.manualLyrics).toBeNull();
      }
    }
  });
});

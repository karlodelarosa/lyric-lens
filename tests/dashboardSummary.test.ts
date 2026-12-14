import { describe, expect, it } from "vitest";
import { getDashboardSummary } from "../src/app/lib/dashboardSummary";
const setlists = [
  {
    id: "old",
    name: "Older setlist",
    songs: ["song"],
    updatedAt: "2026-12-01",
  },
  { id: "latest", name: "Latest draft", songs: [], updatedAt: "2026-12-13" },
];
const songs = [
  {
    id: "song",
    title: "Song",
    artist: "Artist",
    sections: [{ lyrics: "Lyrics" }],
  },
];
describe("dashboard summary", () => {
  it("includes today's service after midnight and ignores past or invalid dates", () => {
    const result = getDashboardSummary({
      schedules: [
        { id: "past", title: "Past", date: "2026-12-13" },
        { id: "today", title: "Today", date: "2026-12-14", setlistId: "old" },
        { id: "future", title: "Future", date: "2026-12-20" },
        { id: "bad", title: "Bad", date: "invalid" },
      ],
      setlists,
      songs,
      flows: [],
      now: new Date(2026, 11, 14, 17),
    });
    expect(result.nextSchedule?.id).toBe("today");
    expect(result.nextSetlist?.id).toBe("old");
    expect(result.latestSetlist?.id).toBe("latest");
    expect(result.attention.map((item) => item.key)).toEqual([
      "schedule-future",
    ]);
  });
  it("offers actionable links for empty scheduled setlists and songs without lyrics", () => {
    const result = getDashboardSummary({
      schedules: [
        {
          id: "today",
          title: "Today",
          date: "2026-12-14",
          setlistId: "latest",
        },
      ],
      setlists,
      songs: [
        ...songs,
        { id: "empty", title: "Empty", artist: "", sections: [] },
      ],
      flows: [],
      now: new Date(2026, 11, 14),
    });
    expect(result.attention.map((item) => item.href)).toEqual([
      "/setlists?edit=latest",
      "/songs/empty/edit",
    ]);
  });
  it("builds real recent work in update order with no invented dates", () => {
    const result = getDashboardSummary({
      schedules: [],
      setlists,
      songs,
      flows: [
        { id: "flow", title: "Recent flow", updatedAt: "2026-12-14" },
        { id: "bad", title: "Invalid", updatedAt: "invalid" },
      ],
      now: new Date(2026, 11, 14),
    });
    expect(result.recentWork.map((item) => item.title)).toEqual([
      "Recent flow",
      "Latest draft",
      "Older setlist",
    ]);
    expect(result.recentWork[1].href).toBe("/setlists?edit=latest");
    expect(result.nextSchedule).toBeUndefined();
  });
});

import { describe, it, expect } from "vitest";
import { buildSegmentNavigationItems } from "../src/app/lib/segmentNavigation";
import type { WorkspaceCue } from "../src/app/lib/presentationWorkspace";
const cue = (id: string, patch: Partial<WorkspaceCue> = {}): WorkspaceCue => ({
  id,
  flowId: "flow",
  segmentId: "music",
  segmentLabel: "Worship",
  kind: "lyrics",
  label: "Verse",
  text: "Lyrics",
  chunkIndex: 0,
  ...patch,
});
describe("nested service navigation", () => {
  it("groups lyrics by song in service order without duplicating section cues", () => {
    const items = buildSegmentNavigationItems([
      cue("welcome", { kind: "welcome", label: "Welcome slide" }),
      cue("a1", { songId: "a", songTitle: "First" }),
      cue("a2", { songId: "a", songTitle: "First" }),
      cue("b1", { songId: "b", songTitle: "Second" }),
    ]);
    expect(items.map((item) => item.label)).toEqual([
      "Welcome slide",
      "First",
      "Second",
    ]);
    expect(items[1].cueIds).toEqual(["a1", "a2"]);
    expect(items[1].cueId).toBe("a1");
  });
  it("groups announcement slides while keeping scripture and custom cues separately selectable", () => {
    const announcement = {
      id: "a",
      title: "Community",
    } as WorkspaceCue["announcement"];
    const items = buildSegmentNavigationItems([
      cue("a1", { kind: "announcement", announcement }),
      cue("a2", { kind: "announcement", announcement }),
      cue("verse", { kind: "cue", label: "Psalm 23" }),
      cue("prayer", { kind: "cue", label: "Prayer" }),
    ]);
    expect(items.map((item) => item.label)).toEqual([
      "Community",
      "Psalm 23",
      "Prayer",
    ]);
    expect(items[0].cueIds).toEqual(["a1", "a2"]);
  });
});

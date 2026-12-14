import { describe, expect, it } from "vitest";
import {
  getSongArrowCue,
  type WorkspaceCue,
} from "../src/app/lib/presentationWorkspace";
const cue = (id: string, kind: WorkspaceCue["kind"]): WorkspaceCue => ({
  id,
  kind,
  flowId: "flow",
  segmentId: "music",
  segmentLabel: "Music",
  label: id,
  text: id,
  chunkIndex: 0,
});
const cues = [
  cue("welcome", "welcome"),
  cue("line-1", "lyrics"),
  cue("line-2", "lyrics"),
  cue("chorus", "lyrics"),
];
describe("song arrow navigation", () => {
  it("moves directly between lyric chunks and sections", () => {
    expect(getSongArrowCue(cues, "line-1", 1)?.id).toBe("line-2");
    expect(getSongArrowCue(cues, "line-2", 1)?.id).toBe("chorus");
    expect(getSongArrowCue(cues, "chorus", -1)?.id).toBe("line-2");
  });
  it("starts at the first lyric and never takes welcome media or leaves the song workspace", () => {
    expect(getSongArrowCue(cues, "welcome", 1)?.id).toBe("line-1");
    expect(getSongArrowCue(cues, "line-1", -1)).toBeNull();
    expect(getSongArrowCue(cues, "chorus", 1)).toBeNull();
    expect(getSongArrowCue([], null, 1)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { parseFullLyrics } from "../src/app/lib/fullLyrics";
import {
  SONG_SECTION_OPTIONS,
  createSongDraft,
  serializeSongDraft,
} from "../src/app/lib/songEditorUtils";

describe("full lyrics import", () => {
  it.each([
    "",
    "words only",
    "Verse 1\nwords",
    "[Verse 1] words",
    "[Unknown]\nwords",
  ])("requires a standalone supported heading: %s", (text) => {
    expect(() => parseFullLyrics(text)).toThrow(/heading/i);
  });
  it("assigns all lyrics to Verse 1 with exactly one heading", () => {
    expect(
      parseFullLyrics("Before\r\n [CHORUS 3] \r\nAfter\r\n\r\nLast"),
    ).toEqual([{ type: "verse", number: "1", lyrics: "Before\nAfter\nLast" }]);
  });
  it("supports every existing type, preserving order, optional numbers and repeated headings", () => {
    const headings = SONG_SECTION_OPTIONS.map(
      ({ label }, i) =>
        `[${label.toUpperCase()}${i === 0 ? " 12" : ""}]\nLine ${i}`,
    );
    const parsed = parseFullLyrics(
      [...headings, "[CHORUS 2]\nAgain", "[CHORUS 2]\nAgain"].join("\n\n"),
    );
    expect(parsed.map((s) => s.type)).toEqual([
      ...SONG_SECTION_OPTIONS.map((s) => s.value),
      "chorus",
      "chorus",
    ]);
    expect(parsed.map((s) => s.number)).toEqual([
      "12",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "2",
      "2",
    ]);
  });
  it("accepts pre-chorus separators, attached numbering and zero", () => {
    expect(
      parseFullLyrics(
        "[pre chorus 0]\nA\n[pre_chorus2]\nB\n[Pre-Chorus 3]\nC",
      ).map((s) => [s.type, s.number]),
    ).toEqual([
      ["pre_chorus", "0"],
      ["pre_chorus", "2"],
      ["pre_chorus", "3"],
    ]);
  });
  it.each([
    "[Verse]\n",
    "[Verse]\n\n[Chorus]\nWords",
    "[Verse]\nWords\n[Chorus]",
    "Before\n[Verse]",
  ])("rejects empty sections: %s", (text) => {
    expect(() => parseFullLyrics(text)).toThrow(/empty/i);
  });
  it("blocks unassigned lyrics before multiple headings", () => {
    expect(() => parseFullLyrics("Keep me\n[Verse]\nA\n[Chorus]\nB")).toThrow(
      /before the first heading/i,
    );
  });
  it("keeps unsupported and inline brackets as lyrics, and one nonblank line per element through save", () => {
    const parsed = parseFullLyrics(
      "[Verse 2]\nOne\n\n[Instrumental]\n[Chorus] inline\n[Chorus]\nTwo\n[Verse -2]\nThree",
    );
    expect(parsed.map((s) => s.lyrics)).toEqual([
      "One\n[Instrumental]\n[Chorus] inline",
      "Two\n[Verse -2]\nThree",
    ]);
    const draft = createSongDraft();
    draft.title = "Title";
    draft.sections = parsed.map((s, i) => ({
      ...draft.sections[0],
      ...s,
      id: String(i),
    }));
    expect(serializeSongDraft(draft).sections.map((s) => s.lyrics)).toEqual(
      parsed.map((s) => s.lyrics),
    );
  });
});

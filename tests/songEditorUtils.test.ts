import { describe, expect, it } from "vitest";
import {
  createSongDraft,
  serializeSongDraft,
  updateDraftSection,
  reorderDraftSections,
} from "../src/app/lib/songEditorUtils";
import type { Song } from "../src/app/contexts/AppContext";
const song: Song = {
  id: "s",
  title: "Title",
  artist: "Artist",
  tags: ["praise"],
  usageCount: 7,
  backgroundVideoUrl: "https://example.com/default.mp4",
  sections: [
    {
      id: "verse",
      type: "verse",
      lyrics: "Verse",
      intensity: 37,
      backgroundVideoUrl: "https://example.com/verse.mp4",
    },
    {
      id: "chorus",
      type: "chorus",
      number: 2,
      lyrics: "Chorus",
      intensity: null,
      backgroundVideoUrl: null,
    },
  ],
};
describe("shared song editor", () => {
  it("preserves existing metadata, optional numbers, custom intensity and backgrounds", () => {
    expect(serializeSongDraft(createSongDraft(song))).toEqual({
      title: song.title,
      artist: song.artist,
      tags: song.tags,
      backgroundVideoUrl: song.backgroundVideoUrl,
      sections: [
        {
          type: "verse",
          number: undefined,
          lyrics: "Verse",
          intensity: 37,
          backgroundVideoUrl: "https://example.com/verse.mp4",
        },
        {
          type: "chorus",
          number: 2,
          lyrics: "Chorus",
          intensity: null,
          backgroundVideoUrl: null,
        },
      ],
    });
  });
  it("keeps edits on both sections when selection changes and reorders by stable identity", () => {
    const original = createSongDraft(song);
    const verseEdit = updateDraftSection(original, "verse", {
      lyrics: "Edited verse",
    });
    const both = updateDraftSection(verseEdit, "chorus", {
      lyrics: "Edited chorus",
    });
    const reordered = reorderDraftSections(both, 0, 1);
    expect(reordered.sections.map((s) => [s.id, s.lyrics])).toEqual([
      ["chorus", "Edited chorus"],
      ["verse", "Edited verse"],
    ]);
    expect(original.sections[0].lyrics).toBe("Verse");
    expect(reordered.sections[1].backgroundVideoUrl).toBe(
      song.sections[0].backgroundVideoUrl,
    );
  });
  it("references selected uploaded assets without changing other backgrounds", () => {
    const draft = createSongDraft(song);
    const result = updateDraftSection(draft, "chorus", {
      backgroundVideoUrl: "https://example.com/existing.mp4",
    });
    expect(serializeSongDraft(result).sections[1].backgroundVideoUrl).toBe(
      "https://example.com/existing.mp4",
    );
    expect(result.backgroundVideoUrl).toBe(song.backgroundVideoUrl);
    expect(result.sections[0].backgroundVideoUrl).toBe(
      song.sections[0].backgroundVideoUrl,
    );
  });
  it("serializes new songs, deduplicates tag chips, and resets section backgrounds to inheritance", () => {
    const draft = createSongDraft();
    draft.title = " New song ";
    draft.tags = "praise, tagalog, praise";
    draft.sections[0].lyrics = " Lyrics ";
    expect(serializeSongDraft(draft)).toMatchObject({
      title: "New song",
      tags: ["praise", "tagalog"],
      backgroundVideoUrl: null,
      sections: [{ lyrics: "Lyrics", backgroundVideoUrl: null }],
    });
  });
  it("rejects invalid drafts and unsafe URLs without silently dropping sections", () => {
    const draft = createSongDraft(song);
    expect(() => serializeSongDraft({ ...draft, title: " " })).toThrow("title");
    expect(() =>
      serializeSongDraft(updateDraftSection(draft, "verse", { lyrics: " " })),
    ).toThrow("lyrics");
    expect(() =>
      serializeSongDraft({
        ...draft,
        backgroundVideoUrl: "javascript:alert(1)",
      }),
    ).toThrow("URL");
    expect(() =>
      serializeSongDraft(updateDraftSection(draft, "verse", { number: "no" })),
    ).toThrow("number");
  });
});

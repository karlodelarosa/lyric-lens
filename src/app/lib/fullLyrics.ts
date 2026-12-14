import type { MobileSongFormSection } from "./mobileSongUtils";
import { SONG_SECTION_OPTIONS, sectionLabel } from "./songEditorUtils";

export type ParsedLyricsSection = Pick<
  MobileSongFormSection,
  "type" | "number" | "lyrics"
>;

// Match a whole line only; unknown bracketed text remains a lyric line.
const headingPattern =
  /^\[\s*(verse|chorus|bridge|pre[-_ ]chorus|intro|outro|tag|custom)\s*(\d+)?\s*\]$/i;

export function parseFullLyrics(text: string): ParsedLyricsSection[] {
  const sections: ParsedLyricsSection[] = [];
  const leading: string[] = [];
  for (const line of text.split(/\r\n|\n|\r/)) {
    if (!line.trim()) continue;
    const match = headingPattern.exec(line.trim());
    if (match) {
      const normalized = match[1].toLowerCase().replace(/[- ]/g, "_");
      const type = SONG_SECTION_OPTIONS.find(
        (option) => option.value === normalized,
      )!.value;
      sections.push({ type, number: match[2] ?? "", lyrics: "" });
    } else {
      const current = sections[sections.length - 1];
      if (current) current.lyrics += `${current.lyrics ? "\n" : ""}${line}`;
      else leading.push(line);
    }
  }
  if (!sections.length)
    throw new Error(
      "Add at least one supported bracketed heading on its own line, such as [Verse 1].",
    );
  const empty = sections.find((section) => !section.lyrics.trim());
  if (empty)
    throw new Error(
      `${sectionLabel(empty)} is empty. Add lyrics or remove its heading.`,
    );
  if (sections.length === 1) {
    return [
      {
        type: "verse",
        number: "1",
        lyrics: [...leading, sections[0].lyrics].join("\n"),
      },
    ];
  }
  if (leading.length)
    throw new Error(
      "Add a supported heading before the first heading’s preceding lyrics. No lyrics have been imported or removed.",
    );
  return sections;
}

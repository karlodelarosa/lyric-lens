import type {
  NewSongInput,
  Song,
  SongSectionType,
} from "../contexts/AppContext";
import {
  createMobileSongFormState,
  serializeMobileSongForm,
  type MobileSongFormState,
  type MobileSongFormSection,
} from "./mobileSongUtils";
export type SongDraft = MobileSongFormState & { backgroundVideoUrl: string };
export const SONG_SECTION_OPTIONS: { value: SongSectionType; label: string }[] =
  [
    { value: "verse", label: "Verse" },
    { value: "chorus", label: "Chorus" },
    { value: "bridge", label: "Bridge" },
    { value: "pre_chorus", label: "Pre-chorus" },
    { value: "intro", label: "Intro" },
    { value: "outro", label: "Outro" },
    { value: "tag", label: "Tag" },
    { value: "custom", label: "Custom" },
  ];
export function sectionLabel(section: {
  type: SongSectionType;
  number?: string | number;
}) {
  return `${SONG_SECTION_OPTIONS.find((option) => option.value === section.type)?.label ?? section.type}${section.number !== undefined && section.number !== "" ? ` ${section.number}` : ""}`;
}
export function createSongDraft(song?: Song): SongDraft {
  const form = createMobileSongFormState(song);
  if (song)
    form.sections = form.sections.map((section, index) => ({
      ...section,
      number:
        song.sections[index].number === undefined
          ? ""
          : String(song.sections[index].number),
    }));
  return { ...form, backgroundVideoUrl: song?.backgroundVideoUrl ?? "" };
}
export function updateDraftSection(
  draft: SongDraft,
  id: string,
  patch: Partial<MobileSongFormSection>,
): SongDraft {
  return {
    ...draft,
    sections: draft.sections.map((section) =>
      section.id === id ? { ...section, ...patch } : section,
    ),
  };
}
export function reorderDraftSections(
  draft: SongDraft,
  from: number,
  to: number,
): SongDraft {
  if (
    from < 0 ||
    to < 0 ||
    from >= draft.sections.length ||
    to >= draft.sections.length
  )
    return draft;
  const sections = [...draft.sections];
  const [section] = sections.splice(from, 1);
  sections.splice(to, 0, section);
  return { ...draft, sections };
}
function validateMediaUrl(value: string | null) {
  if (!value?.trim()) return;
  try {
    if (["https:", "http:"].includes(new URL(value).protocol)) return;
  } catch {
    /* validation message below */
  }
  throw new Error("Background URL must be a valid HTTP or HTTPS URL");
}
export function serializeSongDraft(draft: SongDraft): NewSongInput {
  validateMediaUrl(draft.backgroundVideoUrl);
  for (const section of draft.sections) {
    if (!section.lyrics.trim())
      throw new Error(
        `Add lyrics to ${sectionLabel(section)} or remove the empty section`,
      );
    if (
      section.number.trim() &&
      (!Number.isInteger(Number(section.number)) || Number(section.number) < 0)
    )
      throw new Error("Section number must be a whole number");
    validateMediaUrl(section.backgroundVideoUrl);
  }
  return {
    ...serializeMobileSongForm(draft),
    backgroundVideoUrl: draft.backgroundVideoUrl.trim() || null,
  };
}

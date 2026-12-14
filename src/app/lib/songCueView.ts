export type SongCueView = "lyrics" | "slides";
export const SONG_CUE_VIEW_KEY = "live-song-cue-view";
export function readSongCueView(
  storage: Pick<Storage, "getItem"> | null,
): SongCueView {
  try {
    return storage?.getItem(SONG_CUE_VIEW_KEY) === "slides"
      ? "slides"
      : "lyrics";
  } catch {
    return "lyrics";
  }
}
export function getSlideGridColumns(width: number) {
  return width < 360 ? 1 : width < 520 ? 2 : width < 1100 ? 3 : 4;
}

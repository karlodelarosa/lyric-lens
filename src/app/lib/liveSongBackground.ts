import { resolveBackgroundVideoUrl } from "./sectionIntensity";
export type SongBackgroundChoice =
  | { mode: "default" }
  | { mode: "black" }
  | { mode: "video"; url: string };
export type TakenSongBackground = {
  songId: string;
  videoUrl: string | null;
  black: boolean;
};
export function getTakenSongBackground(
  song: {
    id: string;
    backgroundVideoUrl?: string | null;
    sections: { id: string; backgroundVideoUrl?: string | null }[];
  },
  sectionId: string | undefined,
  choice: SongBackgroundChoice,
): TakenSongBackground {
  return {
    songId: song.id,
    videoUrl:
      choice.mode === "video"
        ? choice.url
        : choice.mode === "default"
          ? song.sections.find((s) => s.id === sectionId)?.backgroundVideoUrl ||
            song.backgroundVideoUrl ||
            null
          : null,
    black: choice.mode === "black",
  };
}
export function resolveLiveSongBackground(
  params: Parameters<typeof resolveBackgroundVideoUrl>[0] & {
    songId?: string | null;
    taken?: TakenSongBackground | null;
  },
) {
  const active =
    params.isLyricsMode && params.taken?.songId === params.songId
      ? params.taken
      : null;
  if (active?.black) return { videoUrl: null, black: true };
  return {
    videoUrl: resolveBackgroundVideoUrl(
      active
        ? {
            ...params,
            sectionBackgroundVideoUrl: null,
            songBackgroundVideoUrl: active.videoUrl,
          }
        : params,
    ),
    black: false,
  };
}

export function readSessionSongBackgrounds(
  storage: Pick<Storage, "getItem"> | null,
  organizationId: string | null,
): Record<string, SongBackgroundChoice> {
  try {
    if (!storage || !organizationId) return {};
    const saved = JSON.parse(
      storage.getItem(`live-song-backgrounds:${organizationId}`) ?? "{}",
    );
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(
      Object.entries(saved).filter(([, value]) => {
        if (!value || typeof value !== "object") return false;
        const choice = value as SongBackgroundChoice;
        return (
          choice.mode === "default" ||
          choice.mode === "black" ||
          (choice.mode === "video" &&
            typeof choice.url === "string" &&
            /^https?:\/\//.test(choice.url))
        );
      }),
    ) as Record<string, SongBackgroundChoice>;
  } catch {
    return {};
  }
}

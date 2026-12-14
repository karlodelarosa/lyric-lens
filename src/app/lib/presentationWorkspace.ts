import type {
  Announcement,
  ServiceFlowSegment,
  Song,
  useApp,
} from "../contexts/AppContext";

export type PresentationState = ReturnType<typeof useApp>["liveState"];
export type WorkspaceSetlist = {
  id: string;
  name: string;
  songs: string[];
  welcomeSlide: { url: string; type: "image" | "video" } | null;
};
export type WorkspaceCue = {
  id: string;
  flowId: string | null;
  segmentId: string;
  segmentLabel: string;
  kind: "lyrics" | "announcement" | "welcome" | "cue" | "countdown";
  label: string;
  text: string;
  songId?: string;
  songTitle?: string;
  sectionId?: string;
  setlistId?: string | null;
  chunkIndex: number;
  announcement?: Announcement;
  media?: { url: string; type: "image" | "video" };
  countdownSeconds?: number;
};

export function getLyricChunks(
  lyrics: string,
  linesPerSlide: number,
): string[] {
  const count = Number.isFinite(linesPerSlide)
    ? Math.max(1, Math.floor(linesPerSlide))
    : 2;
  const lines = lyrics
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  for (let index = 0; index < lines.length; index += count)
    chunks.push(lines.slice(index, index + count).join("\n"));
  return chunks.length ? chunks : [""];
}

export function getSegmentView(segment: ServiceFlowSegment) {
  return segment.kind === "cue" &&
    /\b(scripture|bible|verses?|reading)\b/i.test(segment.label)
    ? "scripture"
    : segment.kind;
}

export function buildWorkspaceCues({
  flowId,
  segments,
  songs,
  setlists,
  useLineChunks,
  linesPerSlide,
}: {
  flowId: string | null;
  segments: ServiceFlowSegment[];
  songs: Song[];
  setlists: WorkspaceSetlist[];
  useLineChunks: boolean;
  linesPerSlide: number;
}): WorkspaceCue[] {
  return segments.flatMap((segment) => {
    const base = {
      flowId,
      segmentId: segment.id,
      segmentLabel: segment.label,
      chunkIndex: 0,
    };
    const key = `${flowId ?? "setlist"}:${segment.id}`;
    if (segment.kind === "music" || segment.kind === "song") {
      const setlist = setlists.find((list) => list.id === segment.setlistId);
      const ids =
        segment.kind === "song" ? [segment.songId] : (setlist?.songs ?? []);
      const lyricCues = ids.flatMap((songId): WorkspaceCue[] => {
        const song = songs.find((item) => item.id === songId);
        if (!song) return [];
        return song.sections.flatMap((section) =>
          (useLineChunks
            ? getLyricChunks(section.lyrics, linesPerSlide)
            : [section.lyrics]
          ).map(
            (text, chunkIndex): WorkspaceCue => ({
              ...base,
              id: `${key}:${song.id}:${section.id}:${chunkIndex}`,
              kind: "lyrics",
              songId: song.id,
              songTitle: song.title,
              sectionId: section.id,
              setlistId: segment.setlistId,
              chunkIndex,
              text,
              label: `${section.type.replaceAll("_", " ")}${section.number ? ` ${section.number}` : ""}`,
            }),
          ),
        );
      });
      const welcome = segment.kind === "music" ? setlist?.welcomeSlide : null;
      return welcome
        ? [
            {
              ...base,
              id: `${key}:welcome`,
              kind: "welcome" as const,
              label: "Welcome slide",
              text: "",
              media: welcome,
              setlistId: segment.setlistId,
            },
            ...lyricCues,
          ]
        : lyricCues;
    }
    if (segment.kind === "announcements")
      return segment.announcements.flatMap((announcement) => {
        const slides = announcement.slides ?? [];
        return (slides.length ? slides : [undefined]).map(
          (media, chunkIndex): WorkspaceCue => ({
            ...base,
            id: `${key}:${announcement.id}:${chunkIndex}`,
            kind: "announcement",
            label: announcement.title,
            text: announcement.body,
            announcement,
            media,
            chunkIndex,
          }),
        );
      });
    if (segment.kind === "welcome")
      return segment.welcomeMedia
        ? [
            {
              ...base,
              id: key,
              kind: "welcome" as const,
              label: segment.label,
              text: "",
              media: segment.welcomeMedia,
            },
          ]
        : [];
    if (segment.kind === "countdown")
      return [
        {
          ...base,
          id: key,
          kind: "countdown" as const,
          label: segment.label,
          text: "",
          countdownSeconds: segment.countdownSeconds ?? 60,
        },
      ];
    if (getSegmentView(segment) === "scripture") {
      return (
        segment.notes?.trim() ? segment.notes.trim().split(/\n\s*\n/) : []
      ).map((paragraph, chunkIndex): WorkspaceCue => {
        const [reference, ...verse] = paragraph.split("\n");
        return {
          ...base,
          id: `${key}:verse:${chunkIndex}`,
          kind: "cue",
          label: reference,
          text: verse.join("\n"),
          chunkIndex,
        };
      });
    }
    return [
      {
        ...base,
        id: key,
        kind: "cue" as const,
        label: segment.label,
        text: segment.notes ?? "",
      },
    ];
  });
}

/** A single atomic update uses the existing synchronized presentation state. */
export function cueToLivePatch(cue: WorkspaceCue): Partial<PresentationState> {
  const patch: Partial<PresentationState> = {
    slideMode: cue.kind,
    currentServiceFlowId: cue.flowId,
    currentSegmentId: cue.segmentId,
    currentSongId: null,
    currentSectionId: null,
    currentSetlistId: cue.setlistId ?? null,
    currentAnnouncementId: null,
    currentAnnouncementTitle: null,
    currentAnnouncementBody: null,
    currentAnnouncementSlides: [],
    currentCueLabel: null,
    currentCueNotes: null,
    welcomeSlideUrl: null,
    welcomeSlideType: null,
    manualLyrics: null,
    displayLyrics: null,
    countdown: null,
    currentChunkIndex: cue.chunkIndex,
    clearText: false,
  };
  if (cue.kind === "lyrics")
    Object.assign(patch, {
      currentSongId: cue.songId,
      currentSectionId: cue.sectionId,
      currentSetlistId: cue.setlistId ?? null,
      displayLyrics: cue.text,
    });
  if (cue.kind === "announcement")
    Object.assign(patch, {
      currentAnnouncementId: cue.announcement?.id ?? null,
      currentAnnouncementTitle: cue.label,
      currentAnnouncementBody: cue.text,
      currentAnnouncementSlides: cue.announcement?.slides ?? [],
    });
  if (cue.kind === "welcome")
    Object.assign(patch, {
      welcomeSlideUrl: cue.media?.url ?? null,
      welcomeSlideType: cue.media?.type ?? null,
    });
  if (cue.kind === "cue")
    Object.assign(patch, {
      currentCueLabel: cue.label,
      currentCueNotes: cue.text,
    });
  if (cue.kind === "countdown") {
    const durationSeconds = cue.countdownSeconds ?? 60;
    patch.countdown = {
      status: "armed",
      durationSeconds,
      remainingSeconds: durationSeconds,
      endAt: null,
      label: cue.label,
      autoAdvance: true,
    };
  }
  return patch;
}

export function findBroadcastCue(
  cues: WorkspaceCue[],
  state: Partial<PresentationState>,
): WorkspaceCue | null {
  if (state.manualLyrics != null) return null;
  return (
    cues.find((cue) => {
      if (
        cue.flowId !== state.currentServiceFlowId ||
        (cue.segmentId !== state.currentSegmentId &&
          !(
            cue.flowId === null &&
            state.currentSegmentId == null &&
            cue.setlistId != null &&
            cue.setlistId === state.currentSetlistId
          )) ||
        cue.kind !== state.slideMode
      )
        return false;
      if (cue.kind === "lyrics")
        return (
          cue.songId === state.currentSongId &&
          cue.sectionId === state.currentSectionId &&
          cue.chunkIndex === state.currentChunkIndex
        );
      if (cue.kind === "announcement")
        return (
          cue.announcement?.id === state.currentAnnouncementId &&
          cue.chunkIndex === state.currentChunkIndex
        );
      if (cue.kind === "welcome")
        return cue.media?.url === state.welcomeSlideUrl;
      if (cue.kind === "cue")
        return (
          cue.label === state.currentCueLabel &&
          cue.text === state.currentCueNotes
        );
      return state.countdown?.label === cue.label;
    }) ?? null
  );
}

export function getAdjacentCue(
  cues: WorkspaceCue[],
  id: string | null,
  direction: 1 | -1,
): WorkspaceCue | null {
  const index = cues.findIndex((cue) => cue.id === id);
  return index < 0 ? null : (cues[index + direction] ?? null);
}

/** Arrow keys in music workspaces step lyrics, skipping optional welcome media. */
export function getSongArrowCue(
  cues: WorkspaceCue[],
  selectedId: string | null,
  direction: 1 | -1,
): WorkspaceCue | null {
  const lyrics = cues.filter((cue) => cue.kind === "lyrics");
  const index = lyrics.findIndex((cue) => cue.id === selectedId);
  if (index < 0) return direction === 1 ? (lyrics[0] ?? null) : null;
  return lyrics[index + direction] ?? null;
}

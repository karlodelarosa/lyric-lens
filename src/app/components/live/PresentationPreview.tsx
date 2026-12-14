import { StaticVideoBackground } from "./StaticVideoBackground";
import { resolveLiveSongBackground } from "../../lib/liveSongBackground";
import { useEffect, useRef, useState } from "react";
import type { Song } from "../../contexts/AppContext";
import {
  cueToLivePatch,
  getLyricChunks,
  type PresentationState,
  type WorkspaceCue,
} from "../../lib/presentationWorkspace";
import { getSectionIntensity } from "../../lib/sectionIntensity";
import { getLiveTextShadow } from "../../lib/liveDisplayUtils";
import { LiveSlideContent } from "./LiveSlideContent";
import { VideoBackground } from "./VideoBackground";
import { cn } from "../../lib/utils";

export function PresentationPreview({
  state,
  songs,
  countdownRemaining,
  staticThumbnail = false,
}: {
  state: PresentationState;
  songs: Song[];
  countdownRemaining?: number | null;
  staticThumbnail?: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);
  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const observer = new ResizeObserver(() =>
      setScale(node.clientWidth / 1920),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const song = songs.find((item) => item.id === state.currentSongId);
  const section = song?.sections.find(
    (item) => item.id === state.currentSectionId,
  );
  const lyrics =
    state.slideMode === "lyrics"
      ? (state.manualLyrics ??
        state.displayLyrics ??
        (section
          ? state.useLineChunks
            ? getLyricChunks(section.lyrics, state.linesPerSlide)[
                state.currentChunkIndex
              ]
            : section.lyrics
          : undefined))
      : undefined;
  const renderScale = staticThumbnail ? 1 : scale;
  const fontSize = staticThumbnail
    ? state.fontSize
    : Math.max(12, state.fontSize * scale);
  const { videoUrl, black: plainBlack } = resolveLiveSongBackground({
    songId: state.currentSongId,
    taken: state.songBackgroundOverride,
    isLyricsMode: state.slideMode === "lyrics",
    sectionBackgroundVideoUrl: section?.backgroundVideoUrl,
    songBackgroundVideoUrl: song?.backgroundVideoUrl,
    liveOverrideUrl: state.backgroundVideoUrl,
    forceSolidBackground: state.forceSolidBackground,
  });
  return (
    <div
      ref={frame}
      className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg bg-black"
    >
      {!state.blackout && !state.clearText && (
        <div
          className={staticThumbnail ? "absolute left-0 top-0" : "contents"}
          style={
            staticThumbnail
              ? {
                  width: 1920,
                  height: 1080,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                }
              : undefined
          }
        >
          <div
            className="absolute inset-x-0 top-0 overflow-hidden"
            style={{
              height:
                state.slideMode === "lyrics" && state.narrowLyricsBackground
                  ? `${Math.min(100, Math.max(10, state.narrowLyricsBackgroundHeight))}%`
                  : "100%",
              background: plainBlack
                ? "#000000"
                : state.background.type === "image"
                  ? `url("${state.background.value}") center / cover`
                  : state.background.value,
            }}
          >
            {!plainBlack &&
              (staticThumbnail ? (
                <StaticVideoBackground
                  videoUrl={videoUrl}
                  intensity={
                    state.slideMode === "lyrics" && section
                      ? getSectionIntensity(section)
                      : 50
                  }
                />
              ) : (
                <VideoBackground
                  videoUrl={videoUrl}
                  intensity={
                    state.slideMode === "lyrics" && section
                      ? getSectionIntensity(section)
                      : 50
                  }
                />
              ))}
          </div>
          <div
            className={cn(
              "absolute inset-0 flex justify-center",
              state.verticalPosition === "top"
                ? "items-start"
                : state.verticalPosition === "bottom"
                  ? "items-end"
                  : "items-center",
            )}
          >
            <LiveSlideContent
              slideMode={state.slideMode}
              welcomeSlideUrl={state.welcomeSlideUrl}
              welcomeSlideType={state.welcomeSlideType}
              announcementTitle={state.currentAnnouncementTitle}
              announcementBody={state.currentAnnouncementBody}
              announcementSlides={state.currentAnnouncementSlides ?? []}
              announcementSlideIndex={state.currentChunkIndex}
              cueLabel={state.currentCueLabel}
              cueNotes={state.currentCueNotes}
              lyrics={lyrics}
              countdownRemainingSeconds={
                countdownRemaining ?? state.countdown?.remainingSeconds
              }
              countdownLabel={state.countdown?.label}
              compact={!staticThumbnail}
              scaledFontSize={fontSize}
              textStyle={{
                fontFamily: state.fontFamily,
                fontSize,
                fontWeight: state.fontWeight,
                color: state.textColor,
                textAlign: state.alignment,
                lineHeight: state.lineHeight,
                textTransform: state.textTransform,
                textShadow: getLiveTextShadow(state.textColor),
                whiteSpace: "pre-wrap",
                paddingTop:
                  state.verticalPosition === "top"
                    ? state.topPadding * renderScale
                    : undefined,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function CuePreview({
  cue,
  state,
  songs,
  backgroundOverride,
  staticThumbnail = false,
}: {
  staticThumbnail?: boolean;
  backgroundOverride?:
    | import("../../lib/liveSongBackground").TakenSongBackground
    | null;
  cue: WorkspaceCue | null;
  state: PresentationState;
  songs: Song[];
}) {
  if (!cue)
    return (
      <div className="flex aspect-video items-center justify-center rounded-lg border bg-black text-sm text-white/50">
        No upcoming cue
      </div>
    );
  return (
    <PresentationPreview
      staticThumbnail={staticThumbnail}
      state={{
        ...state,
        ...cueToLivePatch(cue),
        songBackgroundOverride: backgroundOverride ?? null,
        blackout: false,
        clearText: false,
      }}
      songs={songs}
    />
  );
}

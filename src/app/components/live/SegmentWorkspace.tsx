import { getSlideGridColumns, type SongCueView } from "../../lib/songCueView";
import { useEffect, useRef, useState } from "react";
import { getCueScrollDelta } from "../../lib/cueScroll";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Music,
  Play,
  Pause,
  RotateCcw,
} from "lucide-react";
import type { ServiceFlowSegment } from "../../contexts/AppContext";
import {
  getSegmentView,
  type WorkspaceCue,
  type PresentationState,
} from "../../lib/presentationWorkspace";
import { formatCountdown } from "../../lib/liveDisplayUtils";
import { Button } from "../ui/button";
import { cn } from "../../lib/utils";

export type CueSelectionProps = {
  cues: WorkspaceCue[];
  selectedCueId: string | null;
  liveCueId: string | null;
  nextCueId: string | null;
  onSelect: (cue: WorkspaceCue) => void;
  onTake: (cue: WorkspaceCue) => void;
  queuedCueId?: string | null;
  songView?: SongCueView;
  onSongViewChange?: (view: SongCueView) => void;
  renderSongSlide?: (cue: WorkspaceCue) => React.ReactNode;
  songBackgroundControl?: (songId: string) => React.ReactNode;
};

function CueBadges({
  selected,
  live,
  next,
  queued = false,
}: {
  selected: boolean;
  live: boolean;
  next: boolean;
  queued?: boolean;
}) {
  return (
    <span className="flex flex-wrap gap-1 text-[10px] font-bold uppercase">
      {selected && (
        <span className="rounded border border-primary/50 bg-card px-2 py-1 text-foreground">
          Selected
        </span>
      )}
      {live && (
        <span className="rounded bg-red-500 px-2 py-1 text-white">● Live</span>
      )}
      {queued && (
        <span className="rounded bg-primary px-2 py-1 text-primary-foreground">
          Queued
        </span>
      )}
      {next && !queued && (
        <span className="rounded border border-primary/40 bg-primary/10 px-2 py-1 text-primary">
          Next
        </span>
      )}
    </span>
  );
}

function CueTile({
  cue,
  selectedCueId,
  liveCueId,
  nextCueId,
  queuedCueId,
  onSelect,
  onTake,
  thumbnail = false,
  presentation,
  index,
}: Omit<CueSelectionProps, "cues"> & {
  cue: WorkspaceCue;
  thumbnail?: boolean;
  presentation?: React.ReactNode;
  index: number;
}) {
  const selected = selectedCueId === cue.id,
    live = liveCueId === cue.id,
    next = nextCueId === cue.id;
  return (
    <button
      type="button"
      data-workspace-cue="true"
      data-cue-id={cue.id}
      onFocus={() => onSelect(cue)}
      onClick={() => onSelect(cue)}
      onDoubleClick={() => onTake(cue)}
      aria-pressed={selected}
      aria-label={`${cue.label}, cue ${index + 1}${live ? ", live" : ""}${queuedCueId === cue.id ? ", queued" : next ? ", next" : ""}`}
      title="Click to select; double-click to take live"
      className={cn(
        "w-full overflow-hidden rounded-lg border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected
          ? "border-primary ring-1 ring-primary bg-primary/10"
          : "bg-card hover:bg-accent",
        live && "border-red-400",
        next && !selected && "border-primary/60",
      )}
    >
      {presentation ? (
        <div className="relative" data-song-slide="true">
          <div className="pointer-events-none">{presentation}</div>
          <span className="absolute left-1.5 top-1.5 flex size-5 items-center justify-center rounded-md bg-black/65 text-[10px] font-bold text-white">
            {index + 1}
          </span>
          <span className="absolute bottom-1.5 right-1.5">
            <CueBadges
              selected={selected}
              live={live}
              next={next}
              queued={queuedCueId === cue.id}
            />
          </span>
        </div>
      ) : thumbnail ? (
        <>
          <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-black text-white">
            {cue.media ? (
              cue.media.type === "video" ? (
                <video
                  src={cue.media.url}
                  muted
                  playsInline
                  preload="metadata"
                  className="size-full object-contain"
                />
              ) : (
                <img
                  src={cue.media.url}
                  alt=""
                  loading="lazy"
                  className="size-full object-contain"
                />
              )
            ) : (
              <div className="p-4 text-center">
                <p className="text-base font-bold">{cue.label}</p>
                <p className="mt-2 line-clamp-4 text-xs">{cue.text}</p>
              </div>
            )}
            <span className="absolute left-2 top-2">
              <CueBadges
                selected={selected}
                live={live}
                next={next}
                queued={queuedCueId === cue.id}
              />
            </span>
            {cue.media?.type === "video" && (
              <Play className="absolute bottom-2 right-2 size-5 rounded bg-black/60 p-0.5" />
            )}
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-muted-foreground">
            <span>Slide {cue.chunkIndex + 1}</span>
            {cue.media?.type === "video" && <span>Video</span>}
          </div>
        </>
      ) : (
        <div className="flex items-center gap-3 px-3 py-2">
          <span className="w-7 shrink-0 border-r pr-3 text-center font-bold">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            {cue.kind !== "lyrics" && (
              <p className="mb-1 text-[10px] uppercase text-muted-foreground">
                {cue.label}
              </p>
            )}
            <p className="whitespace-pre-wrap text-sm font-semibold">
              {cue.text ||
                (cue.kind === "countdown"
                  ? formatCountdown(cue.countdownSeconds ?? 60)
                  : "No additional text")}
            </p>
          </div>
          <CueBadges
            selected={selected}
            live={live}
            next={next}
            queued={queuedCueId === cue.id}
          />
        </div>
      )}
    </button>
  );
}

export function MusicSegmentWorkspace(props: CueSelectionProps) {
  const { cues, selectedCueId, onSelect, songView = "lyrics" } = props;
  const [gridColumns, setGridColumns] = useState(3);
  const selectedCueKind = cues.find((cue) => cue.id === selectedCueId)?.kind;
  const songIds = [
    ...new Set(cues.filter((cue) => cue.songId).map((cue) => cue.songId!)),
  ];
  const selectedSongId =
    cues.find((cue) => cue.id === selectedCueId)?.songId ?? songIds[0];
  const songCues = cues.filter(
    (cue) => cue.songId === selectedSongId && cue.kind === "lyrics",
  );
  const sections = [...new Set(songCues.map((cue) => cue.sectionId))].map(
    (sectionId) => {
      const sectionCues = songCues.filter((cue) => cue.sectionId === sectionId);
      return { id: sectionId, label: sectionCues[0].label, cues: sectionCues };
    },
  );
  const workspaceRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = workspaceRef.current;
    if (!root) return;
    const measure = () => setGridColumns(getSlideGridColumns(root.clientWidth));
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    measure();
    return () => observer.disconnect();
  }, [selectedCueKind]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const root = workspaceRef.current;
      const cue = root
        ? Array.from(root.querySelectorAll<HTMLElement>("[data-cue-id]")).find(
            (node) => node.dataset.cueId === selectedCueId,
          )
        : undefined;
      if (!root || !cue) return;
      // Scroll only the cue's own panel, leaving navigation and output previews in place.
      let panel = cue.parentElement;
      while (
        panel &&
        !(
          /auto|scroll/.test(getComputedStyle(panel).overflowY) &&
          panel.scrollHeight > panel.clientHeight
        )
      )
        panel = panel.parentElement;
      if (!panel) return;
      const bounds = panel.getBoundingClientRect();
      const header = cue
        .closest("section")
        ?.querySelector<HTMLElement>("[data-song-section-heading]");
      const cueBounds = cue.getBoundingClientRect();
      const delta = getCueScrollDelta(
        cueBounds.top,
        cueBounds.bottom,
        bounds.top + panel.clientTop + (header?.offsetHeight ?? 0) + 8,
        bounds.top + panel.clientTop + panel.clientHeight - 12,
      );
      if (delta) panel.scrollBy({ top: delta, behavior: "auto" });
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedCueId, selectedSongId, songView, gridColumns]);
  const index = songIds.indexOf(selectedSongId);
  const browseSong = (id: string) => {
    const cue = cues.find((item) => item.songId === id);
    if (cue) onSelect(cue);
  };
  const selectedCue = cues.find((cue) => cue.id === selectedCueId);
  if (selectedCue?.kind === "welcome")
    return (
      <div className="space-y-3">
        <h2 className="text-base font-bold">{selectedCue.label}</h2>
        <CueTile {...props} cue={selectedCue} index={0} thumbnail />
      </div>
    );
  return (
    <div ref={workspaceRef} className="flex h-full min-h-0 flex-col gap-3">
      {songIds.length > 0 && (
        <div
          className="shrink-0 space-y-3 border-b pb-3"
          data-song-navigation="true"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Music className="size-5 shrink-0 text-muted-foreground" />
            <h1 className="min-w-0 text-lg font-bold">
              {cues.find((cue) => cue.songId === selectedSongId)?.songTitle}
            </h1>
            <span className="ml-auto text-xs text-muted-foreground">
              Song {index + 1} of {songIds.length}
            </span>
            <div
              data-live-view-toggle="true"
              role="group"
              aria-label="Song cue view"
              className="flex shrink-0 rounded-lg border bg-card p-0.5"
            >
              {(["lyrics", "slides"] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  aria-pressed={songView === view}
                  onClick={() => props.onSongViewChange?.(view)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium",
                    songView === view
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent",
                  )}
                >
                  {view === "lyrics" ? "Lyrics" : "Slides"}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-8 px-2 text-xs"
              aria-label="Prev song"
              disabled={index <= 0}
              onClick={() => browseSong(songIds[index - 1])}
            >
              <ChevronLeft className="size-3.5" />
              <span className="hidden sm:inline">Prev song</span>
              <span className="sm:hidden">Prev</span>
            </Button>
            {props.songBackgroundControl?.(selectedSongId)}
            <Button
              size="sm"
              variant="outline"
              className="h-8 px-2 text-xs"
              aria-label="Next song"
              disabled={index >= songIds.length - 1}
              onClick={() => browseSong(songIds[index + 1])}
            >
              <span className="hidden sm:inline">Next song</span>
              <span className="sm:hidden">Next</span>
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        {sections.map((section) => (
          <section
            key={section.id}
            aria-label={section.label}
            className="space-y-2"
          >
            <div
              data-song-section-heading="true"
              className="sticky top-0 z-10 flex items-center gap-3 bg-background/95 py-2 backdrop-blur-sm"
            >
              <span
                className="h-px w-5 shrink-0 bg-primary/60"
                aria-hidden="true"
              />
              <h3 className="rounded-md border border-primary/25 bg-primary/10 px-3 py-1.5 text-sm font-bold uppercase tracking-wide">
                {section.label}
              </h3>
              <span className="h-px flex-1 bg-border" aria-hidden="true" />
              <span className="shrink-0 text-xs text-muted-foreground">
                {section.cues.length}{" "}
                {section.cues.length === 1 ? "cue" : "cues"}
              </span>
            </div>
            <div
              className={songView === "slides" ? "grid gap-2" : "space-y-1.5"}
              style={
                songView === "slides"
                  ? {
                      gridTemplateColumns: `repeat(${gridColumns},minmax(0,1fr))`,
                    }
                  : undefined
              }
              data-song-cue-view={songView}
            >
              {section.cues.map((cue) => (
                <CueTile
                  key={cue.id}
                  {...props}
                  cue={cue}
                  index={songCues.indexOf(cue)}
                  presentation={
                    songView === "slides"
                      ? props.renderSongSlide?.(cue)
                      : undefined
                  }
                />
              ))}
            </div>
          </section>
        ))}
      </div>
      {!cues.length && (
        <WorkspaceEmpty>
          No songs or lyrics are assigned to this segment.
        </WorkspaceEmpty>
      )}
    </div>
  );
}

function AnnouncementGroup({
  title,
  cues,
  ...props
}: CueSelectionProps & { title: string }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="rounded-2xl border bg-card/60 p-4">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="mb-3 flex w-full items-center gap-3 text-left"
      >
        <ChevronDown
          className={cn(
            "size-4 shrink-0 transition-transform",
            !open && "-rotate-90",
          )}
        />
        <span>
          <h2 className="font-bold">{title}</h2>
          <span className="text-xs text-muted-foreground">
            {cues.length} {cues.length === 1 ? "slide" : "slides"}
          </span>
        </span>
      </button>
      {open && (
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr))]">
          {cues.map((cue, index) => (
            <CueTile
              key={cue.id}
              {...props}
              cue={cue}
              index={index}
              thumbnail
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function AnnouncementsWorkspace(props: CueSelectionProps) {
  const ids = [...new Set(props.cues.map((cue) => cue.announcement?.id))];
  return (
    <div className="space-y-4">
      {ids.map((id) => {
        const cues = props.cues.filter((cue) => cue.announcement?.id === id);
        return (
          <AnnouncementGroup
            key={id}
            {...props}
            title={cues[0]?.label ?? "Announcement"}
            cues={cues}
          />
        );
      })}
      {!props.cues.length && (
        <WorkspaceEmpty>
          No announcements are assigned to this segment.
        </WorkspaceEmpty>
      )}
    </div>
  );
}

export function WorkspaceEmpty({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="status"
      className="rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground"
    >
      {children}
    </p>
  );
}

export function SegmentWorkspace({
  segment,
  countdown,
  countdownRemaining,
  onStartCountdown,
  onPauseCountdown,
  onRestartCountdown,
  ...props
}: CueSelectionProps & {
  segment: ServiceFlowSegment;
  countdown: PresentationState["countdown"];
  countdownRemaining: number | null;
  onStartCountdown: (cue: WorkspaceCue) => void;
  onPauseCountdown: () => void;
  onRestartCountdown: () => void;
}) {
  const view = getSegmentView(segment);
  if (view === "music" || view === "song")
    return <MusicSegmentWorkspace {...props} />;
  if (view === "announcements") return <AnnouncementsWorkspace {...props} />;
  if (view === "welcome")
    return props.cues.length ? (
      <div className="grid gap-4 sm:grid-cols-2">
        {props.cues.map((cue, index) => (
          <CueTile key={cue.id} {...props} cue={cue} index={index} thumbnail />
        ))}
      </div>
    ) : (
      <WorkspaceEmpty>
        No welcome media is assigned to this segment.
      </WorkspaceEmpty>
    );
  if (view === "countdown") {
    const cue = props.cues[0];
    const isLive = props.liveCueId === cue?.id;
    return (
      <div className="space-y-5">
        {cue && <CueTile {...props} cue={cue} index={0} />}
        <div className="rounded-xl border bg-card p-5">
          <p className="mb-4 text-sm text-muted-foreground">
            Taking this cue live arms the timer. Start it when you are ready. It
            advances to the next service cue when finished.
          </p>
          {isLive && countdown && (
            <p className="mb-4 text-4xl font-bold tabular-nums">
              {formatCountdown(
                countdownRemaining ?? countdown.remainingSeconds,
              )}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => cue && onStartCountdown(cue)}>
              <Play className="size-4" />
              Start live countdown
            </Button>
            {isLive && countdown && (
              <>
                <Button
                  variant="outline"
                  disabled={
                    countdown.status !== "running" &&
                    countdown.status !== "paused"
                  }
                  onClick={onPauseCountdown}
                >
                  <Pause className="size-4" />
                  {countdown.status === "paused" ? "Resume" : "Pause"}
                </Button>
                <Button variant="outline" onClick={onRestartCountdown}>
                  <RotateCcw className="size-4" />
                  Restart
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {view === "scripture" && (
        <p className="text-sm text-muted-foreground">
          Scripture references and verse cues from this segment’s assigned
          content.
        </p>
      )}
      {props.cues.map((cue, index) => (
        <CueTile key={cue.id} {...props} cue={cue} index={index} />
      ))}
      {!props.cues.length && (
        <WorkspaceEmpty>
          No scripture content is assigned. Add a reference and verse text to
          this segment’s notes.
        </WorkspaceEmpty>
      )}
    </div>
  );
}

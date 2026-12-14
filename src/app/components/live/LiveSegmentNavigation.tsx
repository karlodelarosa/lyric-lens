import { useEffect, useState, type ElementType } from "react";
import { ChevronDown, Music, Play } from "lucide-react";
import type { ServiceFlowSegment } from "../../contexts/AppContext";
import {
  getSegmentView,
  type WorkspaceCue,
} from "../../lib/presentationWorkspace";
import { buildSegmentNavigationItems } from "../../lib/segmentNavigation";
import { cn } from "../../lib/utils";
export function LiveSegmentNavigation({
  segments,
  cues,
  selectedSegmentId,
  selectedCue,
  liveCue,
  queuedCue,
  icons,
  labels,
  onSelectSegment,
  onSelectCue,
}: {
  segments: ServiceFlowSegment[];
  cues: WorkspaceCue[];
  selectedSegmentId?: string;
  selectedCue: WorkspaceCue | null;
  liveCue: WorkspaceCue | null;
  queuedCue: WorkspaceCue | null;
  icons: Record<string, ElementType>;
  labels: Record<string, string>;
  onSelectSegment: (id: string) => void;
  onSelectCue: (segmentId: string, cue: WorkspaceCue) => void;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (selectedSegmentId)
      setExpanded((previous) => ({ ...previous, [selectedSegmentId]: true }));
  }, [selectedSegmentId]);
  return (
    <nav aria-label="Segments" className="space-y-2">
      {segments.map((segment) => {
        const view = getSegmentView(segment),
          Icon = icons[view];
        const selected = selectedSegmentId === segment.id;
        const segmentCues = cues.filter((cue) => cue.segmentId === segment.id);
        const items = buildSegmentNavigationItems(segmentCues);
        const live =
          !!liveCue && segmentCues.some((cue) => cue.id === liveCue.id);
        const open = expanded[segment.id] ?? false;
        return (
          <section
            key={segment.id}
            className={cn(
              "overflow-hidden rounded-xl border",
              selected
                ? "border-primary bg-primary/5 ring-1 ring-primary/40"
                : "bg-card/60",
            )}
          >
            <div className="flex items-start gap-1 p-2">
              <button
                type="button"
                aria-current={selected ? "step" : undefined}
                className="flex min-w-0 flex-1 items-start gap-2 px-1 py-1 text-left"
                onClick={() => {
                  onSelectSegment(segment.id);
                  setExpanded((previous) => ({
                    ...previous,
                    [segment.id]: true,
                  }));
                }}
              >
                <Icon className="mt-0.5 size-4 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold">
                    {segment.label}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-muted-foreground">
                    {labels[view]}
                  </span>
                </span>
                {live && (
                  <span className="shrink-0 text-[9px] font-bold text-red-500">
                    ● LIVE
                  </span>
                )}
              </button>
              {items.length > 0 && (
                <button
                  type="button"
                  aria-label={`${open ? "Collapse" : "Expand"} ${segment.label}`}
                  aria-expanded={open}
                  className="rounded p-1 hover:bg-accent"
                  onClick={() =>
                    setExpanded((previous) => ({
                      ...previous,
                      [segment.id]: !open,
                    }))
                  }
                >
                  <ChevronDown
                    className={cn(
                      "size-3.5 transition-transform",
                      open && "rotate-180",
                    )}
                  />
                </button>
              )}
            </div>
            {open && items.length > 0 && (
              <div className="space-y-0.5 px-2 pb-2">
                {items.map((item) => {
                  const active =
                    selected &&
                    !!selectedCue &&
                    item.cueIds.includes(selectedCue.id);
                  const broadcasting =
                    !!liveCue && item.cueIds.includes(liveCue.id);
                  const queued =
                    !!queuedCue && item.cueIds.includes(queuedCue.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs",
                        active
                          ? "bg-primary/20 text-foreground"
                          : "text-muted-foreground hover:bg-accent",
                      )}
                      onClick={() => {
                        const cue = segmentCues.find(
                          (cue) => cue.id === item.cueId,
                        );
                        if (cue) onSelectCue(segment.id, cue);
                      }}
                    >
                      {item.songId ? (
                        <Music className="size-3.5 shrink-0" />
                      ) : (
                        <Play className="size-3 shrink-0" />
                      )}
                      <span className="min-w-0 flex-1 truncate">
                        {item.label}
                      </span>
                      {broadcasting && (
                        <span className="rounded border border-red-500/40 px-1 text-[8px] font-bold text-red-500">
                          LIVE
                        </span>
                      )}
                      {queued && (
                        <span className="rounded bg-primary/15 px-1 text-[8px] font-bold text-primary">
                          QUEUED
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </nav>
  );
}

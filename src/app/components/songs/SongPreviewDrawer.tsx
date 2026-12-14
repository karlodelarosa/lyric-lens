import { useEffect, useRef, useState } from "react";
import type { Song } from "../../contexts/AppContext";
import { sectionLabel } from "../../lib/songEditorUtils";
import { getSectionIntensity } from "../../lib/sectionIntensity";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "../ui/sheet";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Pencil, Video } from "lucide-react";

export function SongPreviewDrawer({
  song,
  onClose,
  onEdit,
}: {
  song: Song | null;
  onClose: () => void;
  onEdit: (song: Song) => void;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  useEffect(() => {
    setActiveId(song?.sections[0]?.id ?? null);
    if (body.current) body.current.scrollTop = 0;
  }, [song?.id]);
  const jumpToSection = (id: string) => {
    setActiveId(id);
    const container = body.current;
    const section = container
      ? Array.from(
          container.querySelectorAll<HTMLElement>("[data-song-section]"),
        ).find((node) => node.dataset.songSection === id)
      : undefined;
    if (container && section)
      container.scrollTo({
        top:
          container.scrollTop +
          section.getBoundingClientRect().top -
          container.getBoundingClientRect().top -
          16,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
  };
  return (
    <Sheet
      open={Boolean(song)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="mobile-viewport-drawer flex h-[var(--app-viewport-height,100dvh)] w-full max-w-full flex-col gap-0 p-0 sm:max-w-xl [&>button]:size-11 md:[&>button]:size-7">
        <SheetHeader className="shrink-0 space-y-2 border-b p-5 pr-10">
          <SheetTitle className="text-xl">{song?.title}</SheetTitle>
          <SheetDescription>
            {song?.artist || "Artist not specified"}
          </SheetDescription>
          <div className="flex flex-wrap gap-1.5">
            {song?.tags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="px-2 py-0.5 text-xs"
              >
                {tag}
              </Badge>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {song?.sections.length} sections · Used in {song?.usageCount}{" "}
            {song?.usageCount === 1 ? "service" : "services"}
          </p>
          <nav
            aria-label="Song sections"
            className="flex gap-1.5 overflow-x-auto pt-1"
          >
            {song?.sections.map((section) => (
              <Button
                type="button"
                key={section.id}
                variant={activeId === section.id ? "default" : "outline"}
                size="sm"
                className="h-11 shrink-0 text-sm md:h-8 md:text-xs"
                aria-current={activeId === section.id ? "location" : undefined}
                onClick={() => jumpToSection(section.id)}
              >
                {sectionLabel(section)}
              </Button>
            ))}
          </nav>
        </SheetHeader>
        <div
          ref={body}
          className="min-h-0 flex-1 divide-y overflow-y-auto px-5"
          onScroll={() => {
            const container = body.current;
            if (!container) return;
            const top = container.getBoundingClientRect().top + 20;
            const current = Array.from(
              container.querySelectorAll<HTMLElement>("[data-song-section]"),
            ).find((node) => node.getBoundingClientRect().bottom > top);
            if (current) setActiveId(current.dataset.songSection ?? null);
          }}
        >
          {song?.sections.map((section) => (
            <section
              key={section.id}
              data-song-section={section.id}
              className="space-y-3 py-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {sectionLabel(section)}
                </h3>
                {(section.backgroundVideoUrl || song.backgroundVideoUrl) && (
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Video className="size-3" />
                    {section.backgroundVideoUrl
                      ? "Section background"
                      : "Song background"}{" "}
                    · {getSectionIntensity(section)}%
                  </span>
                )}
              </div>
              <p className="whitespace-pre-wrap text-base leading-7">
                {section.lyrics}
              </p>
            </section>
          ))}
        </div>
        <SheetFooter
          className="shrink-0 flex-row justify-end border-t bg-card/50 p-4"
          style={{ paddingBottom: "max(16px,env(safe-area-inset-bottom))" }}
        >
          <Button
            type="button"
            size="sm"
            className="h-11 md:h-8"
            variant="outline"
            onClick={onClose}
          >
            Close
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-11 md:h-8"
            onClick={() => {
              if (song) onEdit(song);
            }}
          >
            <Pencil className="size-4" />
            Edit song
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

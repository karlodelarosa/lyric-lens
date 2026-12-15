import { getSnowCapPlacement } from "../../lib/christmasTheme";
import { Link } from "react-router";
import type { Song, useApp } from "../../contexts/AppContext";
import { buildLiveUrl } from "../../lib/liveStateSync";
import { format, isValid, parseISO } from "date-fns";
import {
  Edit,
  Play,
  MoreHorizontal,
  Download,
  Check,
  Trash2,
  ListMusic,
  ImageIcon,
} from "lucide-react";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "../ui/dropdown-menu";

type Setlist = ReturnType<typeof useApp>["setlists"][number];
export function SetlistSummaryCard({
  setlist,
  songs,
  serviceDate,
  offline,
  online,
  onEdit,
  onDownload,
  onDelete,
}: {
  setlist: Setlist;
  songs: Song[];
  serviceDate?: string;
  offline: boolean;
  online: boolean;
  onEdit: () => void;
  onDownload: () => void;
  onDelete: () => void;
}) {
  const dateValue = serviceDate || setlist.updatedAt;
  const date =
    dateValue && isValid(parseISO(dateValue)) ? parseISO(dateValue) : null;
  const updated =
    setlist.updatedAt && isValid(parseISO(setlist.updatedAt))
      ? format(parseISO(setlist.updatedAt), "MMM d, yyyy")
      : null;
  return (
    <article
      data-snow-cap={getSnowCapPlacement()}
      className="christmas-snow-card flex min-w-0 flex-col rounded-2xl border bg-card/80 p-4 shadow-sm transition-shadow hover:shadow-md"
    >
      <header className="mb-3 flex items-start gap-3">
        <div
          title={
            date
              ? `${serviceDate ? "Service date" : "Last updated"}: ${format(date, "MMM d, yyyy")}`
              : "No date assigned"
          }
          className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 text-primary"
        >
          {date ? (
            <>
              <span className="text-[10px] font-bold uppercase">
                {format(date, "MMM")}
              </span>
              <span className="text-xl font-bold leading-6 text-foreground">
                {format(date, "dd")}
              </span>
            </>
          ) : (
            <ListMusic className="size-6" />
          )}
        </div>
        <div className="min-w-0 flex-1 border-l pl-3">
          <button
            type="button"
            className="w-full text-left text-base font-bold hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={onEdit}
          >
            {setlist.name}
          </button>
          <p className="mt-1 text-xs text-muted-foreground">
            {updated ? `Updated ${updated} · ` : ""}
            {setlist.songs.length}{" "}
            {setlist.songs.length === 1 ? "song" : "songs"}
          </p>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
            {offline && (
              <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <Check className="size-3" />
                Available offline
              </span>
            )}
            {setlist.welcomeSlide && (
              <span className="flex items-center gap-1">
                <ImageIcon className="size-3" />
                Welcome media
              </span>
            )}
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            type="button"
            aria-label={`Actions for ${setlist.name}`}
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <MoreHorizontal className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onEdit}>
              <Edit className="size-4" />
              Edit setlist
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!online && !offline}
              onSelect={onDownload}
            >
              {offline ? (
                <Check className="size-4" />
              ) : (
                <Download className="size-4" />
              )}
              {offline ? "Refresh offline download" : "Download for offline"}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              <Trash2 className="size-4" />
              Move to Trash
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <ol className="mb-3 flex-1 border-t">
        {setlist.songs.map((id, index) => {
          const song = songs.find((item) => item.id === id);
          return (
            <li
              key={`${id}-${index}`}
              className="grid grid-cols-[1.25rem_minmax(0,1fr)] items-baseline gap-2 border-b py-1.5 text-xs sm:grid-cols-[1.25rem_minmax(0,1fr)_minmax(90px,0.7fr)]"
            >
              <span className="text-muted-foreground">{index + 1}.</span>
              <span className="truncate font-semibold" title={song?.title}>
                {song?.title ?? "Unavailable song"}
                <span className="mt-0.5 block truncate text-[11px] font-normal text-muted-foreground sm:hidden">
                  {song?.artist || "—"}
                </span>
              </span>
              <span
                className="hidden truncate text-muted-foreground sm:block"
                title={song?.artist}
              >
                {song?.artist || "—"}
              </span>
            </li>
          );
        })}
        {!setlist.songs.length && (
          <li className="border-b py-8 text-center text-xs text-muted-foreground">
            No songs added yet.
          </li>
        )}
      </ol>
      <footer className="mt-auto flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 px-3 text-xs"
          onClick={onEdit}
        >
          <Edit className="size-3.5" />
          Edit setlist
        </Button>
        <Button size="sm" className="h-8 px-3 text-xs" asChild>
          <Link to={buildLiveUrl({ setlistId: setlist.id })}>
            <Play className="size-3.5 fill-current" />
            Use in Live
          </Link>
        </Button>
      </footer>
    </article>
  );
}

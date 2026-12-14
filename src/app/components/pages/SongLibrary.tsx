import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { useOrganization } from "@frontend/contexts/OrganizationContext";
import { useApp, type Song } from "../../contexts/AppContext";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Music,
  Filter,
  LayoutGrid,
  List,
  MoreHorizontal,
  Eye,
  ArrowDownAZ,
} from "lucide-react";
import { usePagination } from "../../lib/usePagination";
import { filterMobileSongs } from "../../lib/mobileSongUtils";
import { ListPagination } from "../ListPagination";
import { SongPreviewDrawer } from "../songs/SongPreviewDrawer";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "../ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "../ui/alert-dialog";
import { toast } from "sonner";

export function SongLibrary() {
  const {
    organizations,
    activeOrganization,
    activeOrganizationId,
    setActiveOrganizationId,
    isLoading: orgLoading,
    loadError: orgError,
  } = useOrganization();
  const { songs, songsLoading, songsError, deleteSong } = useApp();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [deleting, setDeleting] = useState<Song | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const search = params.get("q") ?? "",
    tag = params.get("tag") ?? "all",
    sort = params.get("sort") ?? "title",
    view = params.get("view") ?? "list";
  const selectedSong =
    songs.find((song) => song.id === params.get("preview")) ?? null;
  const updateParams = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const tags = useMemo(
    () =>
      [...new Set(songs.flatMap((song) => song.tags))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [songs],
  );
  const filtered = useMemo(() => {
    const result = filterMobileSongs(songs, search).filter(
      (song) => tag === "all" || song.tags.includes(tag),
    );
    return sort === "usage"
      ? result.sort(
          (a, b) =>
            b.usageCount - a.usageCount || a.title.localeCompare(b.title),
        )
      : result;
  }, [songs, search, tag, sort]);
  const pagination = usePagination(filtered, [
    search,
    tag,
    sort,
    activeOrganizationId,
  ]);
  const editSong = (song: Song) =>
    navigate(`/songs/${encodeURIComponent(song.id)}/edit`, {
      state: { returnTo: location.pathname + location.search },
    });
  const preview = (song: Song) => updateParams("preview", song.id);
  const songTags = (song: Song) => (
    <div className="flex flex-wrap gap-1">
      {song.tags.slice(0, 4).map((item) => (
        <Badge
          key={item}
          variant="secondary"
          className="px-2 py-0.5 text-[11px]"
        >
          {item}
        </Badge>
      ))}
      {song.tags.length > 4 && (
        <span
          className="text-xs text-muted-foreground"
          title={song.tags.slice(4).join(", ")}
        >
          +{song.tags.length - 4}
        </span>
      )}
      {!song.tags.length && (
        <span className="text-xs text-muted-foreground">—</span>
      )}
    </div>
  );
  const actions = (song: Song) => (
    <div
      className="flex items-center justify-end gap-1"
      onClick={(event) => event.stopPropagation()}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-11 md:size-8"
        aria-label={`Edit ${song.title}`}
        onClick={() => editSong(song)}
      >
        <Pencil className="size-4" />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          type="button"
          className="flex size-11 shrink-0 md:size-8 items-center justify-center rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Actions for ${song.title}`}
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="song-mobile-menu">
          <DropdownMenuItem onSelect={() => preview(song)}>
            <Eye className="size-4" />
            Preview song
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => editSong(song)}>
            <Pencil className="size-4" />
            Edit song
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setDeleting(song)}
          >
            <Trash2 className="size-4" />
            Move to Trash
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
  return (
    <div className="song-library flex h-full min-h-0 min-w-0 flex-col gap-4 overflow-hidden p-4 md:p-5">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Song Library</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {songs.length} songs
            {activeOrganization ? ` · ${activeOrganization.name}` : ""}
          </p>
        </div>
        <Button
          size="sm"
          className="h-11 shrink-0 text-sm md:h-8 md:text-xs"
          asChild
          disabled={!activeOrganizationId}
        >
          <Link
            to="/songs/new"
            state={{ returnTo: location.pathname + location.search }}
          >
            <Plus className="size-4" />
            Add song
          </Link>
        </Button>
      </header>
      {(orgError || songsError) && (
        <p role="alert" className="text-sm text-destructive">
          {orgError || songsError}
        </p>
      )}
      {!activeOrganizationId && !orgLoading && (
        <p className="text-sm text-muted-foreground">
          Select or create an organization to manage songs.
        </p>
      )}
      <div
        className="flex shrink-0 flex-wrap items-center gap-2"
        aria-label="Song library controls"
      >
        <div className="relative min-w-0 flex-1 md:min-w-48">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search songs"
            value={search}
            onChange={(event) => updateParams("q", event.target.value)}
            placeholder="Search songs…"
            className="h-11 pl-9 text-base md:h-9 md:text-sm"
          />
        </div>
        <Select
          value={tag}
          onValueChange={(value) => updateParams("tag", value)}
        >
          <SelectTrigger
            aria-label="Filter by tag"
            className="relative h-11 w-11 shrink-0 px-3 text-base md:h-9 md:w-36 md:text-xs [&>svg:last-child]:hidden md:[&>svg:last-child]:block"
          >
            <Filter className="size-3.5" />
            <span className="hidden md:inline">
              <SelectValue />
            </span>
            {tag !== "all" && (
              <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-primary md:hidden" />
            )}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tags</SelectItem>
            {tags
              .filter((item) => item !== "all")
              .map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <Select
          value={sort}
          onValueChange={(value) => updateParams("sort", value)}
        >
          <SelectTrigger
            aria-label="Sort songs"
            className="relative h-11 w-11 shrink-0 px-3 text-base md:h-9 md:w-40 md:text-xs [&>svg:last-child]:hidden md:[&>svg:last-child]:block"
          >
            <ArrowDownAZ className="size-4 md:hidden" />
            <span className="hidden md:inline">
              <SelectValue />
            </span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="title">Title (A–Z)</SelectItem>
            <SelectItem value="usage">Most used</SelectItem>
          </SelectContent>
        </Select>
        <div
          className="hidden gap-0.5 rounded-lg border p-0.5 md:flex"
          role="group"
          aria-label="Song view"
        >
          <Button
            size="icon"
            variant={view === "grid" ? "default" : "ghost"}
            className="size-8"
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            onClick={() => updateParams("view", "grid")}
          >
            <LayoutGrid className="size-4" />
          </Button>
          <Button
            size="icon"
            variant={view !== "grid" ? "default" : "ghost"}
            className="size-8"
            aria-label="List view"
            aria-pressed={view !== "grid"}
            onClick={() => updateParams("view", "list")}
          >
            <List className="size-4" />
          </Button>
        </div>
        {organizations.length > 1 && (
          <Select
            value={activeOrganizationId ?? ""}
            onValueChange={setActiveOrganizationId}
          >
            <SelectTrigger
              aria-label="Organization"
              className="hidden h-9 w-40 text-xs md:flex"
            >
              <SelectValue placeholder="Organization" />
            </SelectTrigger>
            <SelectContent>
              {organizations.map((org) => (
                <SelectItem key={org.id} value={org.id}>
                  {org.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      {songsLoading || orgLoading ? (
        <p
          role="status"
          className="rounded-xl border p-10 text-center text-sm text-muted-foreground"
        >
          Loading songs…
        </p>
      ) : !filtered.length ? (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <Music className="mx-auto mb-3 size-8 text-primary" />
          <p className="font-medium">
            {songs.length
              ? "No matching songs"
              : "Your library is ready for its first song"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {songs.length
              ? "Try another search or tag."
              : "Add a song to start building your collection."}
          </p>
        </div>
      ) : (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden md:rounded-xl md:border md:bg-card/60">
          <div
            className="song-library-scroll min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden md:overflow-auto"
            aria-label="Songs"
          >
            <div className="space-y-2 md:hidden" aria-label="Song list">
              {pagination.paginatedItems.map((song) => (
                <article
                  key={song.id}
                  className="flex min-w-0 items-center gap-1 rounded-xl border bg-card/70 px-2 py-2"
                >
                  <button
                    type="button"
                    aria-label={`Preview ${song.title}`}
                    onClick={() => preview(song)}
                    className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-1 text-left"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Music className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-base font-semibold leading-5">
                        {song.title}
                      </span>
                      <span className="mt-1 block truncate text-sm text-muted-foreground">
                        {song.artist || "Artist not specified"}
                      </span>
                    </span>
                  </button>
                  {actions(song)}
                </article>
              ))}
            </div>
            <div className="hidden md:block">
              {view === "grid" ? (
                <div className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-3">
                  {pagination.paginatedItems.map((song) => (
                    <article
                      key={song.id}
                      className="space-y-3 rounded-lg border bg-card p-3"
                    >
                      <button
                        type="button"
                        onClick={() => preview(song)}
                        className="flex w-full items-center gap-3 text-left"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Music className="size-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">
                            {song.title}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {song.artist || "Artist not specified"}
                          </span>
                        </span>
                      </button>
                      {songTags(song)}
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">
                          Used in {song.usageCount} services
                        </p>
                        {actions(song)}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow>
                      <TableHead className="h-10 pl-4 text-xs">Song</TableHead>
                      <TableHead className="hidden h-10 text-xs md:table-cell">
                        Tags
                      </TableHead>
                      <TableHead className="h-10 text-center text-xs">
                        <span className="hidden sm:inline">
                          Used in services
                        </span>
                        <span className="sm:hidden">Used</span>
                      </TableHead>
                      <TableHead className="h-10 w-20">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagination.paginatedItems.map((song) => (
                      <TableRow
                        key={song.id}
                        className="cursor-pointer"
                        onClick={() => preview(song)}
                      >
                        <TableCell className="py-2.5 pl-4">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              preview(song);
                            }}
                            className="flex max-w-full items-center gap-3 text-left"
                          >
                            <span className="hidden size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary sm:flex">
                              <Music className="size-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold">
                                {song.title}
                              </span>
                              <span className="block text-xs text-muted-foreground">
                                {song.artist || "Artist not specified"}
                              </span>
                            </span>
                          </button>
                          <div className="mt-1.5 md:hidden">
                            {songTags(song)}
                          </div>
                        </TableCell>
                        <TableCell className="hidden max-w-xs py-2.5 md:table-cell">
                          {songTags(song)}
                        </TableCell>
                        <TableCell className="py-2.5 text-center text-sm font-semibold tabular-nums">
                          {song.usageCount}
                        </TableCell>
                        <TableCell className="py-2.5 pr-3">
                          {actions(song)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
          <div className="shrink-0 border-t bg-background py-2 md:bg-card/60 md:px-4 md:py-3">
            <ListPagination
              className="song-library-pagination"
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              rangeStart={pagination.rangeStart}
              rangeEnd={pagination.rangeEnd}
              pageSize={pagination.pageSize}
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
            />
          </div>
        </div>
      )}
      <SongPreviewDrawer
        song={selectedSong}
        onClose={() => updateParams("preview", "")}
        onEdit={editSong}
      />
      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open && !deletePending) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Move song to Trash?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.title} can be restored from Trash.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletePending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deletePending}
              onClick={async (event) => {
                event.preventDefault();
                if (!deleting) return;
                setDeletePending(true);
                try {
                  await deleteSong(deleting.id);
                  if (selectedSong?.id === deleting.id)
                    updateParams("preview", "");
                  setDeleting(null);
                  toast.success("Song moved to Trash");
                } catch {
                  toast.error("Could not delete song");
                } finally {
                  setDeletePending(false);
                }
              }}
            >
              {deletePending ? "Moving…" : "Move to Trash"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

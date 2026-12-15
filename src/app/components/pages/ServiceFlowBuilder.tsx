import { getSnowCapPlacement } from "../../lib/christmasTheme";
import { useDeleteConfirmation } from "../useDeleteConfirmation";
import { useEffect, useMemo, useRef, useState } from "react";

import { Link } from "react-router";
import { useOrganization } from "@frontend/contexts/OrganizationContext";
import {
  getServiceFlow,
  SERVICE_FLOW_WELCOME_MEDIA_ACCEPT,
  SERVICE_FLOW_WELCOME_MEDIA_MAX_BYTES,
  uploadServiceFlowWelcomeMedia,
} from "@frontend/lib/api/serviceFlows";
import { useApp, type ServiceFlowSegmentKind } from "../../contexts/AppContext";
import { cn } from "../../lib/utils";
import {
  filterAndSortFlows,
  moveSegment,
} from "../../lib/serviceFlowBuilderUtils";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "../ui/dropdown-menu";
import { buildLiveUrl } from "../../lib/liveStateSync";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import {
  GitBranch,
  GripVertical,
  Plus,
  Trash2,
  Copy,
  Pencil,
  Search,
  Play,
  ArrowUp,
  ArrowDown,
  MoreHorizontal,
  Music,
  Megaphone,
  Flag,
  Image as ImageIcon,
  Timer,
  Layers,
  FolderOpen,
  Upload,
  ChevronDown,
  X,
  AlertCircle,
} from "lucide-react";
import { Button } from "../ui/button";
import { AssetPicker } from "../assets/AssetPicker";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { toast } from "sonner";

type EditableSegment = {
  clientId: string;
  label: string;
  kind: ServiceFlowSegmentKind;
  notes: string;
  setlistId: string;
  announcementIds: string[];
  songId: string;
  welcomeMediaUrl: string;
  welcomeMediaType: "image" | "video";
  countdownValue: string;
  countdownUnit: "seconds" | "minutes";
};

const SEGMENT_PRESETS: { label: string; kind: ServiceFlowSegmentKind }[] = [
  { label: "Opening Prayer", kind: "cue" },
  { label: "Remarks", kind: "cue" },
  { label: "Praise & Worship", kind: "music" },
  { label: "Opening Song", kind: "song" },
  { label: "Altar Call", kind: "song" },
  { label: "Offering", kind: "cue" },
  { label: "Announcements", kind: "announcements" },
  { label: "Welcome", kind: "welcome" },
  { label: "Countdown", kind: "countdown" },
  { label: "Sermon", kind: "cue" },
  { label: "Benediction", kind: "cue" },
];

function createSegment(partial?: Partial<EditableSegment>): EditableSegment {
  return {
    clientId: crypto.randomUUID(),
    label: partial?.label ?? "New Segment",
    kind: partial?.kind ?? "cue",
    notes: partial?.notes ?? "",
    setlistId: partial?.setlistId ?? "",
    announcementIds: partial?.announcementIds ?? [],
    songId: partial?.songId ?? "",
    welcomeMediaUrl: partial?.welcomeMediaUrl ?? "",
    welcomeMediaType: partial?.welcomeMediaType ?? "image",
    countdownValue: partial?.countdownValue ?? "5",
    countdownUnit: partial?.countdownUnit ?? "minutes",
  };
}

interface SegmentDetailsProps {
  segment: EditableSegment;
  onChange: (clientId: string, patch: Partial<EditableSegment>) => void;
  onRemove: (clientId: string) => void;
  setlists: { id: string; name: string; songs: string[] }[];
  announcements: { id: string; title: string }[];
  songs: { id: string; title: string; artist: string }[];
  organizationId: string | null;
}

function SegmentDetails({
  segment,
  onChange,
  onRemove,
  setlists,
  announcements,
  songs,
  organizationId,
}: SegmentDetailsProps) {
  const [isUploadingWelcomeMedia, setIsUploadingWelcomeMedia] = useState(false);
  const [assetPickerOpen, setAssetPickerOpen] = useState(false);
  const welcomeMediaFileInputRef = useRef<HTMLInputElement>(null);

  const handleWelcomeMediaFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !organizationId) return;

    if (file.size > SERVICE_FLOW_WELCOME_MEDIA_MAX_BYTES) {
      toast.error("File exceeds the 20 MB limit");
      return;
    }

    setIsUploadingWelcomeMedia(true);
    try {
      const { slide } = await uploadServiceFlowWelcomeMedia(
        organizationId,
        file,
      );
      onChange(segment.clientId, {
        welcomeMediaUrl: slide.url,
        welcomeMediaType: slide.type,
      });
      toast.success("Welcome media uploaded");
    } catch {
      toast.error("Failed to upload welcome media");
    } finally {
      setIsUploadingWelcomeMedia(false);
    }
  };
  const toggleAnnouncement = (announcementId: string, checked: boolean) => {
    const current = segment.announcementIds;
    const next = checked
      ? [...current, announcementId]
      : current.filter((id) => id !== announcementId);
    onChange(segment.clientId, { announcementIds: next });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
        <div className="space-y-1.5">
          <Label className="text-xs" htmlFor="segment-title">
            Segment title
          </Label>
          <Input
            className="h-9 text-sm"
            id="segment-title"
            value={segment.label}
            onChange={(e) =>
              onChange(segment.clientId, { label: e.target.value })
            }
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs" htmlFor="segment-kind">
            Segment type
          </Label>
          <Select
            value={segment.kind}
            onValueChange={(value: ServiceFlowSegmentKind) =>
              onChange(segment.clientId, {
                kind: value,
                setlistId: value === "music" ? segment.setlistId : "",
                announcementIds:
                  value === "announcements" ? segment.announcementIds : [],
                songId: value === "song" ? segment.songId : "",
                welcomeMediaUrl:
                  value === "welcome" ? segment.welcomeMediaUrl : "",
              })
            }
          >
            <SelectTrigger className="h-9 w-full text-sm" id="segment-kind">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cue">Custom</SelectItem>
              <SelectItem value="music">Setlist</SelectItem>
              <SelectItem value="song">Song</SelectItem>
              <SelectItem value="announcements">Announcements</SelectItem>
              <SelectItem value="welcome">Welcome media</SelectItem>
              <SelectItem value="countdown">Countdown</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {segment.kind === "music" && (
        <div className="space-y-2">
          <Label htmlFor="segment-setlist">Linked setlist</Label>
          <Select
            value={segment.setlistId || "none"}
            onValueChange={(value) =>
              onChange(segment.clientId, {
                setlistId: value === "none" ? "" : value,
              })
            }
          >
            <SelectTrigger id="segment-setlist">
              <SelectValue placeholder="Select setlist" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No setlist</SelectItem>
              {setlists.map((setlist) => (
                <SelectItem key={setlist.id} value={setlist.id}>
                  {setlist.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {segment.kind === "announcements" && (
        <div className="space-y-2">
          <Label>Announcements from bank</Label>
          {announcements.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No announcements in the bank yet.{" "}
              <Link to="/announcements" className="underline">
                Add some first
              </Link>
              .
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {announcements.map((item) => {
                const checked = segment.announcementIds.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className="flex items-center gap-1 text-xs border rounded px-2 py-1 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        toggleAnnouncement(item.id, e.target.checked)
                      }
                    />
                    {item.title}
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}

      {segment.kind === "song" && (
        <div className="space-y-2">
          <Label>Song</Label>
          {songs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No songs in your library yet.{" "}
              <Link to="/songs" className="underline">
                Add some first
              </Link>
              .
            </p>
          ) : (
            <Select
              value={segment.songId || "none"}
              onValueChange={(value) =>
                onChange(segment.clientId, {
                  songId: value === "none" ? "" : value,
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select song" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No song</SelectItem>
                {songs.map((song) => (
                  <SelectItem key={song.id} value={song.id}>
                    {song.title}
                    {song.artist ? ` — ${song.artist}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <p className="text-xs text-muted-foreground">
            Use this for a single opening song, altar call, or similar — no
            setlist required.
          </p>
        </div>
      )}

      {segment.kind === "welcome" && (
        <section
          className="overflow-hidden rounded-xl border bg-card/60"
          aria-label="Welcome media"
        >
          <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
            <h3 className="text-xs font-semibold">Presentation media</h3>
            <span className="text-[11px] text-muted-foreground">
              Image or looping video
            </span>
          </div>
          <div className="relative flex aspect-video max-h-56 w-full items-center justify-center overflow-hidden bg-black/95">
            {segment.welcomeMediaUrl ? (
              <>
                {segment.welcomeMediaType === "video" ? (
                  <video
                    key={segment.welcomeMediaUrl}
                    src={segment.welcomeMediaUrl}
                    muted
                    loop
                    autoPlay
                    playsInline
                    controls
                    className="size-full object-contain"
                  />
                ) : (
                  <img
                    src={segment.welcomeMediaUrl}
                    alt="Selected welcome media"
                    className="size-full object-contain"
                  />
                )}
                <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-black/65 px-2 py-1 text-[10px] font-medium text-white">
                  {segment.welcomeMediaType === "video" ? "VIDEO" : "IMAGE"}
                </span>
              </>
            ) : (
              <div className="space-y-2 p-5 text-center text-white/60">
                <ImageIcon className="mx-auto size-7" />
                <p className="text-xs">Choose media for this segment</p>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 p-3">
            <Button
              type="button"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              disabled={isUploadingWelcomeMedia || !organizationId}
              onClick={() => setAssetPickerOpen(true)}
            >
              <FolderOpen className="size-3.5" />
              {segment.welcomeMediaUrl
                ? "Replace from library"
                : "Choose from library"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 text-xs"
              onClick={() => welcomeMediaFileInputRef.current?.click()}
              disabled={isUploadingWelcomeMedia || !organizationId}
            >
              <Upload className="size-3.5" />
              {isUploadingWelcomeMedia ? "Uploading…" : "Upload new"}
            </Button>
            {segment.welcomeMediaUrl && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="ml-auto h-8 px-2 text-xs text-muted-foreground"
                disabled={isUploadingWelcomeMedia}
                onClick={() =>
                  onChange(segment.clientId, {
                    welcomeMediaUrl: "",
                    welcomeMediaType: "image",
                  })
                }
              >
                Remove
              </Button>
            )}
          </div>
          <details className="group border-t px-3 py-2.5">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xs text-muted-foreground [&::-webkit-details-marker]:hidden">
              External URL & media type
              <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <div className="min-w-0 flex-1 space-y-1.5">
                <Label htmlFor="welcome-media-url" className="text-xs">
                  Media URL
                </Label>
                <Input
                  id="welcome-media-url"
                  className="h-8 text-xs"
                  value={segment.welcomeMediaUrl}
                  onChange={(event) =>
                    onChange(segment.clientId, {
                      welcomeMediaUrl: event.target.value,
                    })
                  }
                  placeholder="https://example.com/welcome.mp4"
                />
              </div>
              <Select
                value={segment.welcomeMediaType}
                onValueChange={(value: "image" | "video") =>
                  onChange(segment.clientId, { welcomeMediaType: value })
                }
              >
                <SelectTrigger
                  aria-label="Welcome media type"
                  className="h-8 w-24 text-xs"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="image">Image</SelectItem>
                  <SelectItem value="video">Video</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </details>
          <AssetPicker
            open={assetPickerOpen}
            onOpenChange={setAssetPickerOpen}
            organizationId={organizationId}
            currentUrl={segment.welcomeMediaUrl}
            onSelect={(asset) =>
              onChange(segment.clientId, {
                welcomeMediaUrl: asset.url,
                welcomeMediaType: asset.type,
              })
            }
          />
          <input
            ref={welcomeMediaFileInputRef}
            type="file"
            accept={SERVICE_FLOW_WELCOME_MEDIA_ACCEPT}
            className="hidden"
            onChange={handleWelcomeMediaFileSelected}
          />
        </section>
      )}

      {segment.kind === "countdown" && (
        <div className="space-y-2">
          <Label>Countdown duration</Label>
          <div className="flex gap-2 items-center">
            <Input
              type="number"
              min={1}
              className="w-24"
              value={segment.countdownValue}
              onChange={(e) =>
                onChange(segment.clientId, { countdownValue: e.target.value })
              }
            />
            <Select
              value={segment.countdownUnit}
              onValueChange={(value: "seconds" | "minutes") =>
                onChange(segment.clientId, { countdownUnit: value })
              }
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="seconds">Seconds</SelectItem>
                <SelectItem value="minutes">Minutes</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground">
            Selecting this segment live arms the timer; the operator starts it
            from Live Mode, and it auto-advances to the next segment at 0:00.
          </p>
        </div>
      )}
      {segment.kind === "music" && segment.setlistId && (
        <div className="rounded-xl border bg-primary/5 p-4">
          <h3 className="mb-3 text-lg font-bold">Setlist preview</h3>
          <div className="divide-y rounded-lg border bg-card px-3">
            {(
              setlists.find((list) => list.id === segment.setlistId)?.songs ??
              []
            )
              .map((id) => songs.find((song) => song.id === id))
              .filter((song): song is NonNullable<typeof song> => Boolean(song))
              .map((song) => (
                <div
                  key={song.id}
                  className="flex items-center gap-3 py-3 text-sm"
                >
                  <Music className="size-4 shrink-0" />
                  {song.title}
                </div>
              ))}
            {!setlists.find((list) => list.id === segment.setlistId)?.songs
              ?.length && (
              <p className="py-3 text-sm text-muted-foreground">
                This setlist has no songs yet.
              </p>
            )}
          </div>
        </div>
      )}
      <details
        className="group rounded-lg border px-3 py-2.5"
        open={segment.notes ? true : undefined}
      >
        <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium [&::-webkit-details-marker]:hidden">
          Operator notes
          <span className="ml-auto mr-2 text-[10px] font-normal text-muted-foreground">
            Private
          </span>
          <ChevronDown className="size-3.5 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <Label htmlFor="segment-notes" className="sr-only">
          Operator notes
        </Label>
        <Textarea
          id="segment-notes"
          rows={2}
          className="mt-3 min-h-16 text-xs"
          value={segment.notes}
          onChange={(event) =>
            onChange(segment.clientId, { notes: event.target.value })
          }
          placeholder="Add a reminder for the operator…"
        />
      </details>
    </div>
  );
}

const segmentKinds = {
  cue: { label: "Custom", icon: Flag },
  music: { label: "Setlist", icon: Music },
  song: { label: "Song", icon: Music },
  announcements: { label: "Announcements", icon: Megaphone },
  welcome: { label: "Welcome media", icon: ImageIcon },
  countdown: { label: "Countdown", icon: Timer },
};

function SegmentOrderRow({
  segment,
  index,
  count,
  selected,
  onSelect,
  onMove,
  onRemove,
  children,
}: {
  children?: React.ReactNode;
  segment: EditableSegment;
  index: number;
  count: number;
  selected: boolean;
  onSelect: () => void;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ isDragging }, drag, preview] = useDrag({
    type: "SEGMENT",
    item: { index },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  });
  const [, drop] = useDrop({
    accept: "SEGMENT",
    hover: (item: { index: number }) => {
      if (item.index !== index) {
        onMove(item.index, index);
        item.index = index;
      }
    },
  });
  preview(drop(ref));
  const Icon = segmentKinds[segment.kind].icon;
  return (
    <div
      ref={ref}
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-xl border bg-card/50 p-3 transition-colors",
        selected && "border-primary bg-primary/10",
        isDragging && "opacity-40",
      )}
    >
      <button
        ref={(node) => {
          drag(node);
        }}
        type="button"
        aria-label={`Move ${segment.label}; use the segment menu to reorder with keyboard`}
        className="cursor-grab rounded p-1 text-muted-foreground active:cursor-grabbing"
      >
        <GripVertical className="size-5" />
      </button>
      <button
        onClick={onSelect}
        aria-pressed={selected}
        className="flex min-w-0 flex-1 items-center gap-3 text-left lg:max-w-56"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold">
          {index + 1}
        </span>
        <span className="hidden size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 sm:flex">
          <Icon className="size-5" />
        </span>
        <span className="min-w-0">
          <span className="block break-words text-sm font-bold">
            {segment.label}
          </span>
          <span className="text-xs text-muted-foreground">
            {segmentKinds[segment.kind].label}
          </span>
        </span>
      </button>
      <div className="order-last w-full min-w-0 lg:order-none lg:w-auto lg:flex-1 lg:border-l lg:pl-4">
        {children}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${segment.label}`}
          className="rounded-md p-2 hover:bg-accent"
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onSelect}>
            <Pencil className="size-4" />
            Edit segment
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={index === 0}
            onSelect={() => onMove(index, index - 1)}
          >
            <ArrowUp className="size-4" />
            Move up
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={index === count - 1}
            onSelect={() => onMove(index, index + 1)}
          >
            <ArrowDown className="size-4" />
            Move down
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={onRemove}>
            <Trash2 className="size-4" />
            Remove segment
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function SegmentAssignment({
  segment,
  setlists,
  songs,
  announcements,
  onChange,
  onManage,
}: Pick<
  SegmentDetailsProps,
  "segment" | "setlists" | "songs" | "announcements" | "onChange"
> & { onManage: () => void }) {
  if (segment.kind === "music" || segment.kind === "song") {
    const music = segment.kind === "music";
    const value = music ? segment.setlistId : segment.songId;
    const options = music
      ? setlists.map((item) => ({ id: item.id, title: item.name }))
      : songs;
    const assigned = options.some((item) => item.id === value);
    return (
      <div className="flex items-center gap-3">
        {!assigned && (
          <AlertCircle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
        )}
        <Select
          value={assigned ? value : "none"}
          onValueChange={(id) =>
            onChange(
              segment.clientId,
              music
                ? { setlistId: id === "none" ? "" : id }
                : { songId: id === "none" ? "" : id },
            )
          }
        >
          <SelectTrigger
            aria-label={`${music ? "Setlist" : "Song"} for ${segment.label}`}
            className={cn(
              "h-9 min-w-0 flex-1 text-xs",
              !assigned && "border-amber-500/30 bg-amber-500/5",
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">
              Choose {music ? "setlist" : "song"}
            </SelectItem>
            {options.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {music && assigned && (
          <span className="shrink-0 text-xs text-muted-foreground">
            {setlists.find((item) => item.id === value)?.songs.length ?? 0}{" "}
            songs
          </span>
        )}
      </div>
    );
  }
  if (segment.kind === "announcements")
    return (
      <div className="flex flex-wrap items-center gap-2">
        {segment.announcementIds.map((id) => (
          <span
            key={id}
            className="flex max-w-full items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-xs"
          >
            <Megaphone className="size-3 shrink-0" />
            <span className="truncate">
              {announcements.find((item) => item.id === id)?.title ??
                "Unavailable announcement"}
            </span>
            <button
              aria-label={`Remove ${announcements.find((item) => item.id === id)?.title ?? "announcement"} from ${segment.label}`}
              className="rounded p-1 hover:bg-primary/15"
              onClick={() =>
                onChange(segment.clientId, {
                  announcementIds: segment.announcementIds.filter(
                    (item) => item !== id,
                  ),
                })
              }
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        {!segment.announcementIds.length && (
          <span className="text-xs text-muted-foreground">
            No announcements assigned
          </span>
        )}
        <Button
          size="sm"
          variant="outline"
          className="ml-auto h-8 text-xs"
          onClick={onManage}
        >
          Manage
        </Button>
      </div>
    );
  return (
    <div className="flex items-center gap-3">
      {segment.kind === "welcome" && segment.welcomeMediaUrl && (
        <div className="aspect-video w-24 shrink-0 overflow-hidden rounded-md border bg-black">
          {segment.welcomeMediaType === "video" ? (
            <video
              src={segment.welcomeMediaUrl}
              muted
              preload="metadata"
              className="size-full object-cover"
            />
          ) : (
            <img
              src={segment.welcomeMediaUrl}
              alt="Assigned welcome media"
              className="size-full object-cover"
            />
          )}
        </div>
      )}
      <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
        {segment.kind === "welcome"
          ? segment.welcomeMediaUrl
            ? "Welcome media assigned"
            : "No media assigned"
          : segment.kind === "countdown"
            ? `${segment.countdownValue} ${segment.countdownUnit}`
            : segment.notes || "Add operator notes"}
      </span>
      <Button
        size="sm"
        variant="outline"
        className="h-8 text-xs"
        onClick={onManage}
      >
        {segment.kind === "welcome" ? "Change" : "Configure"}
      </Button>
    </div>
  );
}

export function ServiceFlowBuilder() {
  const {
    activeOrganizationId,
    isLoading: isOrgLoading,
    loadError: orgLoadError,
  } = useOrganization();
  const {
    setlists,
    announcements,
    songs,
    serviceFlowList,
    serviceFlowsLoading,
    serviceFlowsError,
    addServiceFlow,
    updateServiceFlow,
    deleteServiceFlow,
    duplicateServiceFlow,
  } = useApp();

  const loadRequestRef = useRef(0);
  const autoSelectedOrg = useRef<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(
    null,
  );
  const [search, setSearch] = useState("");
  const [baseline, setBaseline] = useState("");
  const [structureOpen, setStructureOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [sort, setSort] = useState<"updated" | "title">("updated");
  const [editingFlowId, setEditingFlowId] = useState<string | null>(null);
  const [flowTitle, setFlowTitle] = useState("");
  const [flowDescription, setFlowDescription] = useState("");
  const [segments, setSegments] = useState<EditableSegment[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingFlow, setIsLoadingFlow] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [customLabel, setCustomLabel] = useState("");
  const [customKind, setCustomKind] = useState<ServiceFlowSegmentKind>("cue");

  const snapshot = JSON.stringify({ flowTitle, flowDescription, segments });
  const dirty = editorOpen && !isLoadingFlow && snapshot !== baseline;
  const confirmDiscard = () =>
    !dirty || window.confirm("Discard unsaved changes to this service flow?");
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const filteredFlows = useMemo(
    () => filterAndSortFlows(serviceFlowList, search, sort),
    [serviceFlowList, search, sort],
  );
  const selectedSegment =
    segments.find((segment) => segment.clientId === selectedSegmentId) ??
    segments[0];

  const resetBuilder = () => {
    loadRequestRef.current += 1;
    setIsLoadingFlow(false);
    setIsAddDialogOpen(false);
    setStructureOpen(false);
    setDetailsOpen(false);
    setEditorOpen(false);
    setSelectedSegmentId(null);
    setEditingFlowId(null);
    setFlowTitle("");
    setFlowDescription("");
    setSegments([]);
  };

  const loadFlow = async (flowId: string, discardConfirmed = false) => {
    if (!activeOrganizationId || (!discardConfirmed && !confirmDiscard()))
      return;

    const requestId = ++loadRequestRef.current;
    setEditingFlowId(flowId);
    setEditorOpen(true);
    setSelectedSegmentId(null);
    setIsLoadingFlow(true);
    try {
      const { serviceFlow } = await getServiceFlow(
        activeOrganizationId,
        flowId,
      );
      if (requestId !== loadRequestRef.current) return;
      setEditingFlowId(serviceFlow.id);
      setFlowTitle(serviceFlow.title);
      setFlowDescription(serviceFlow.description ?? "");
      const loadedSegments = serviceFlow.segments.map((segment) => {
        const countdownSeconds = segment.countdownSeconds ?? 300;
        const useMinutes =
          countdownSeconds >= 60 && countdownSeconds % 60 === 0;

        return createSegment({
          label: segment.label,
          kind: segment.kind,
          notes: segment.notes ?? "",
          setlistId: segment.setlistId ?? "",
          announcementIds: segment.announcements.map((item) => item.id),
          songId: segment.songId ?? "",
          welcomeMediaUrl: segment.welcomeMedia?.url ?? "",
          welcomeMediaType: segment.welcomeMedia?.type ?? "image",
          countdownValue: String(
            useMinutes ? countdownSeconds / 60 : countdownSeconds,
          ),
          countdownUnit: useMinutes ? "minutes" : "seconds",
        });
      });
      setSegments(loadedSegments);
      setBaseline(
        JSON.stringify({
          flowTitle: serviceFlow.title,
          flowDescription: serviceFlow.description ?? "",
          segments: loadedSegments,
        }),
      );
    } catch (error) {
      if (requestId !== loadRequestRef.current) return;
      resetBuilder();
      toast.error(
        error instanceof Error ? error.message : "Failed to load service flow",
      );
    } finally {
      if (requestId === loadRequestRef.current) setIsLoadingFlow(false);
    }
  };

  useEffect(() => {
    resetBuilder();
    // Clear the previous organization's draft when switching workspaces.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeOrganizationId]);

  useEffect(() => {
    if (
      !activeOrganizationId ||
      serviceFlowsLoading ||
      !serviceFlowList.length ||
      editorOpen ||
      autoSelectedOrg.current === activeOrganizationId
    )
      return;
    autoSelectedOrg.current = activeOrganizationId;
    void loadFlow(
      filterAndSortFlows(serviceFlowList, "", "updated")[0].id,
      true,
    );
  }, [activeOrganizationId, serviceFlowsLoading, serviceFlowList, editorOpen]);

  const handleMoveSegment = (from: number, to: number) => {
    setSegments((previous) => moveSegment(previous, from, to));
  };

  const handleChangeSegment = (
    clientId: string,
    patch: Partial<EditableSegment>,
  ) => {
    setSegments((prev) =>
      prev.map((segment) =>
        segment.clientId === clientId ? { ...segment, ...patch } : segment,
      ),
    );
  };

  const handleRemoveSegment = (clientId: string) => {
    setSegments((prev) =>
      prev.filter((segment) => segment.clientId !== clientId),
    );
  };

  const addPresetSegment = (preset: {
    label: string;
    kind: ServiceFlowSegmentKind;
  }) => {
    const segment = createSegment(preset);
    setSegments((prev) => [...prev, segment]);
    setSelectedSegmentId(segment.clientId);
    setIsAddDialogOpen(false);
  };

  const addCustomSegment = () => {
    if (!customLabel.trim()) {
      toast.error("Segment label is required");
      return;
    }

    const segment = createSegment({
      label: customLabel.trim(),
      kind: customKind,
    });
    setSegments((prev) => [...prev, segment]);
    setSelectedSegmentId(segment.clientId);
    setCustomLabel("");
    setCustomKind("cue");
    setIsAddDialogOpen(false);
  };

  const buildPayloadSegments = () =>
    segments.map((segment) => {
      const countdownRaw = Number(segment.countdownValue);
      const countdownSeconds =
        segment.kind === "countdown" &&
        Number.isFinite(countdownRaw) &&
        countdownRaw > 0
          ? Math.round(
              countdownRaw * (segment.countdownUnit === "minutes" ? 60 : 1),
            )
          : null;

      return {
        label: segment.label.trim(),
        kind: segment.kind,
        notes: segment.notes.trim() || null,
        setlistId:
          segment.kind === "music" && segment.setlistId
            ? segment.setlistId
            : null,
        announcementIds:
          segment.kind === "announcements" ? segment.announcementIds : [],
        songId:
          segment.kind === "song" && segment.songId ? segment.songId : null,
        welcomeMedia:
          segment.kind === "welcome" && segment.welcomeMediaUrl
            ? {
                url: segment.welcomeMediaUrl,
                type: segment.welcomeMediaType,
              }
            : null,
        countdownSeconds,
      };
    });

  const handleSave = async () => {
    if (!flowTitle.trim()) {
      toast.error("Flow title is required");
      return;
    }

    if (segments.length === 0) {
      toast.error("Add at least one segment");
      return;
    }

    for (const segment of segments) {
      if (!segment.label.trim()) {
        toast.error("Every segment needs a label");
        return;
      }

      if (
        segment.kind === "countdown" &&
        !(Number(segment.countdownValue) > 0)
      ) {
        toast.error(`"${segment.label}" needs a countdown duration above 0`);
        return;
      }
    }

    setIsSaving(true);
    try {
      const payload = {
        title: flowTitle.trim(),
        description: flowDescription.trim() || null,
        segments: buildPayloadSegments(),
      };

      if (editingFlowId) {
        await updateServiceFlow(editingFlowId, payload);
        toast.success("Service flow updated");
      } else {
        const created = await addServiceFlow(payload);
        setEditingFlowId(created.id);
        toast.success("Service flow created");
      }
      setBaseline(snapshot);
      setStructureOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save service flow",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const { requestDelete, dialog: deleteDialog } = useDeleteConfirmation({
    kind: "service flow",
    description:
      "This removes the flow and its segment assignments. Your songs, setlists, and uploaded files will remain available.",
    onDelete: async (id) => {
      await deleteServiceFlow(id);
      if (editingFlowId === id) resetBuilder();
      toast.success("Service flow deleted");
    },
  });

  const handleDuplicate = async (flowId: string) => {
    if (!confirmDiscard()) return;
    try {
      const duplicated = await duplicateServiceFlow(flowId);
      await loadFlow(duplicated.id, true);
      toast.success("Service flow duplicated");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to duplicate service flow",
      );
    }
  };

  if (!activeOrganizationId && !isOrgLoading) {
    return (
      <div className="p-8">
        <p className="text-muted-foreground">
          Select or create an organization to manage service flows.
        </p>
      </div>
    );
  }

  return (
    <DndProvider backend={HTML5Backend}>
      {deleteDialog}
      <div className="flex min-h-full flex-col gap-4 p-4 md:h-full md:min-h-0 md:p-5">
        <header className="flex flex-wrap items-center gap-5">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <GitBranch className="size-7" />
            Service Flows
          </h1>
          <Button
            size="sm"
            variant="outline"
            className="border-primary/40 text-primary"
            disabled={isSaving}
            onClick={() => {
              if (!confirmDiscard()) return;
              resetBuilder();
              setBaseline(
                JSON.stringify({
                  flowTitle: "",
                  flowDescription: "",
                  segments: [],
                }),
              );
              setEditorOpen(true);
              setStructureOpen(true);
            }}
          >
            <Plus className="size-4" />
            New flow
          </Button>
        </header>
        {(orgLoadError || serviceFlowsError) && (
          <p role="alert" className="text-xs text-destructive">
            {orgLoadError ?? serviceFlowsError}
          </p>
        )}
        <div className="grid min-h-0 flex-1 gap-3 md:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)]">
          <aside
            data-snow-cap={getSnowCapPlacement()}
            className="christmas-snow-card flex min-h-0 flex-col rounded-xl border bg-card/60 p-3"
            aria-label="Saved flows"
          >
            <h2 className="mb-3 text-base font-bold">Saved flows</h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search flows"
                placeholder="Search flows…"
                className="h-9 pl-9 text-xs"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Select
              value={sort}
              onValueChange={(value: "updated" | "title") => setSort(value)}
            >
              <SelectTrigger
                aria-label="Sort flows"
                className="mt-2 h-8 w-full border-0 bg-transparent text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updated">Last updated</SelectItem>
                <SelectItem value="title">Name (A–Z)</SelectItem>
              </SelectContent>
            </Select>
            <div className="mt-2 min-h-0 flex-1 overflow-y-auto md:max-h-none max-h-48">
              {serviceFlowsLoading ? (
                <p role="status" className="py-6 text-xs text-muted-foreground">
                  Loading flows…
                </p>
              ) : !filteredFlows.length ? (
                <p className="py-6 text-xs text-muted-foreground">
                  {search
                    ? "No matching flows."
                    : "Create your first service flow."}
                </p>
              ) : (
                filteredFlows.map((flow) => (
                  <div
                    key={flow.id}
                    className={cn(
                      "flex items-center gap-2 border-b p-2",
                      editingFlowId === flow.id &&
                        "rounded-lg border-transparent bg-primary/10",
                    )}
                  >
                    <button
                      disabled={isSaving}
                      onClick={() => void loadFlow(flow.id)}
                      aria-pressed={editingFlowId === flow.id}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <Layers
                        className={cn(
                          "size-4 shrink-0",
                          editingFlowId === flow.id
                            ? "text-primary"
                            : "text-muted-foreground",
                        )}
                      />
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold">
                          {flow.title}
                        </span>
                        <span className="mt-1 block text-[11px] text-muted-foreground">
                          {flow.segmentCount} segments
                        </span>
                      </span>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        disabled={isSaving}
                        aria-label={`Actions for ${flow.title}`}
                        className="rounded p-1 hover:bg-accent"
                      >
                        <MoreHorizontal className="size-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onSelect={() => void handleDuplicate(flow.id)}
                        >
                          <Copy className="size-4" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => requestDelete(flow.id, flow.title)}
                        >
                          <Trash2 className="size-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))
              )}
            </div>
          </aside>
          <section
            data-snow-cap={getSnowCapPlacement()}
            className="christmas-snow-card flex min-h-0 min-w-0 flex-col rounded-xl border bg-card/60"
            aria-label="Flow workspace"
          >
            {!editorOpen ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <Layers className="mb-3 size-8 text-primary" />
                <h2 className="text-base font-bold">Select a service flow</h2>
                <p className="mt-2 text-xs text-muted-foreground">
                  Choose a saved flow to assign content, or create a new flow.
                </p>
              </div>
            ) : (
              <>
                <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <Layers className="size-6 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <h2 className="break-words text-lg font-bold">
                        {flowTitle || "Untitled flow"}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        {segments.length} segments
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isLoadingFlow || isSaving}
                      onClick={() => setStructureOpen(true)}
                    >
                      <Pencil className="size-3.5" />
                      Edit structure
                    </Button>
                    {editingFlowId && (
                      <Button
                        size="sm"
                        asChild
                        disabled={dirty || isLoadingFlow || isSaving}
                      >
                        <Link
                          to={buildLiveUrl({ serviceFlowId: editingFlowId })}
                          aria-disabled={dirty || isLoadingFlow || isSaving}
                          onClick={(event) => {
                            if (dirty || isLoadingFlow || isSaving)
                              event.preventDefault();
                          }}
                        >
                          <Play className="size-3.5 fill-current" />
                          Use in Live
                        </Link>
                      </Button>
                    )}
                  </div>
                </header>
                {isLoadingFlow ? (
                  <p
                    role="status"
                    className="p-6 text-sm text-muted-foreground"
                  >
                    Loading service flow…
                  </p>
                ) : (
                  <fieldset
                    disabled={isSaving}
                    className="min-h-0 min-w-0 flex-1 space-y-2 overflow-y-auto p-3 disabled:opacity-60"
                  >
                    {segments.map((segment, index) => (
                      <SegmentOrderRow
                        key={segment.clientId}
                        segment={segment}
                        index={index}
                        count={segments.length}
                        selected={false}
                        onSelect={() => {
                          setSelectedSegmentId(segment.clientId);
                          setDetailsOpen(true);
                        }}
                        onMove={handleMoveSegment}
                        onRemove={() => handleRemoveSegment(segment.clientId)}
                      >
                        <SegmentAssignment
                          segment={segment}
                          setlists={setlists}
                          songs={songs}
                          announcements={announcements}
                          onChange={handleChangeSegment}
                          onManage={() => {
                            setSelectedSegmentId(segment.clientId);
                            setDetailsOpen(true);
                          }}
                        />
                      </SegmentOrderRow>
                    ))}
                    {!segments.length && (
                      <p className="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground">
                        Add segments to build your service order.
                      </p>
                    )}
                    <Dialog
                      open={isAddDialogOpen}
                      onOpenChange={setIsAddDialogOpen}
                    >
                      <DialogTrigger asChild>
                        <button className="inline-flex h-8 items-center gap-1 rounded-lg border border-primary/40 px-3 text-xs font-medium text-primary hover:bg-primary/5">
                          <Plus className="w-4 h-4 mr-1" />
                          Add segment
                        </button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add segment</DialogTitle>
                          <DialogDescription>
                            Use a preset or create a custom segment like
                            Birthday Greetings.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="flex flex-wrap gap-2">
                            {SEGMENT_PRESETS.map((preset) => (
                              <Button
                                key={preset.label}
                                size="sm"
                                variant="secondary"
                                onClick={() => addPresetSegment(preset)}
                              >
                                {preset.label}
                              </Button>
                            ))}
                          </div>
                          <div className="border-t pt-4 space-y-3">
                            <p className="text-sm font-medium">
                              Custom segment
                            </p>
                            <Input
                              placeholder="e.g. Birthday Greetings"
                              value={customLabel}
                              onChange={(e) => setCustomLabel(e.target.value)}
                            />
                            <Select
                              value={customKind}
                              onValueChange={(value: ServiceFlowSegmentKind) =>
                                setCustomKind(value)
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="cue">Cue</SelectItem>
                                <SelectItem value="music">Music</SelectItem>
                                <SelectItem value="song">Song</SelectItem>
                                <SelectItem value="announcements">
                                  Announcements
                                </SelectItem>
                                <SelectItem value="welcome">
                                  Welcome media
                                </SelectItem>
                                <SelectItem value="countdown">
                                  Countdown
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <Button
                              className="w-full"
                              onClick={addCustomSegment}
                            >
                              Add custom segment
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </fieldset>
                )}
                <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t p-3">
                  <p
                    role="status"
                    className={cn(
                      "rounded-lg px-3 py-2 text-xs",
                      dirty
                        ? "bg-amber-500/10 text-amber-800 dark:text-amber-300"
                        : "text-muted-foreground",
                    )}
                  >
                    {dirty ? "● Unsaved changes" : "All changes saved"}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isSaving || isLoadingFlow}
                      onClick={() => {
                        if (!confirmDiscard()) return;
                        if (editingFlowId) {
                          const saved = JSON.parse(baseline);
                          setFlowTitle(saved.flowTitle);
                          setFlowDescription(saved.flowDescription);
                          setSegments(saved.segments);
                          setSelectedSegmentId(null);
                        } else resetBuilder();
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      disabled={!dirty || isLoadingFlow || isSaving}
                      onClick={handleSave}
                    >
                      {isSaving ? "Saving…" : "Save changes"}
                    </Button>
                  </div>
                </footer>
              </>
            )}
          </section>
        </div>
        <Dialog open={structureOpen} onOpenChange={setStructureOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Edit flow structure</DialogTitle>
              <DialogDescription>
                Update the flow name and description. Add, reorder, or edit
                segments in the workspace.
              </DialogDescription>
            </DialogHeader>
            <Label htmlFor="flow-title">Title</Label>
            <Input
              id="flow-title"
              value={flowTitle}
              onChange={(event) => setFlowTitle(event.target.value)}
            />
            <Label htmlFor="flow-description">Description</Label>
            <Input
              id="flow-description"
              value={flowDescription}
              onChange={(event) => setFlowDescription(event.target.value)}
            />
            <Button size="sm" onClick={() => setStructureOpen(false)}>
              Done
            </Button>
          </DialogContent>
        </Dialog>
        <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
          <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
            <DialogHeader className="shrink-0 border-b px-5 py-4">
              <DialogTitle className="text-base">Edit segment</DialogTitle>
              <DialogDescription className="text-xs">
                Assign content and configure this part of your service.
              </DialogDescription>
            </DialogHeader>
            <div className="min-h-0 overflow-y-auto px-5 py-4">
              {selectedSegment && (
                <SegmentDetails
                  key={selectedSegment.clientId}
                  segment={selectedSegment}
                  onChange={handleChangeSegment}
                  onRemove={(id) => {
                    handleRemoveSegment(id);
                    setDetailsOpen(false);
                  }}
                  setlists={setlists}
                  announcements={announcements}
                  songs={songs}
                  organizationId={activeOrganizationId}
                />
              )}
            </div>
            <footer className="flex shrink-0 items-center justify-between gap-3 border-t px-5 py-3">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-8 gap-1.5 px-2 text-xs text-destructive hover:text-destructive"
                onClick={() => {
                  if (selectedSegment)
                    handleRemoveSegment(selectedSegment.clientId);
                  setDetailsOpen(false);
                }}
              >
                <Trash2 className="size-3.5" />
                Remove segment
              </Button>
              <div className="flex items-center gap-3">
                <span className="hidden text-[10px] text-muted-foreground sm:block">
                  Save the flow to apply changes
                </span>
                <Button
                  size="sm"
                  className="h-8 px-4 text-xs"
                  onClick={() => setDetailsOpen(false)}
                >
                  Done
                </Button>
              </div>
            </footer>
          </DialogContent>
        </Dialog>
      </div>
    </DndProvider>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Link,
  useBlocker,
  useBeforeUnload,
  useLocation,
  useNavigate,
} from "react-router";
import { useOrganization } from "@frontend/contexts/OrganizationContext";
import { useApp, type Song } from "../../contexts/AppContext";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { ArrowLeft, Plus, Trash2, X, Video, ChevronDown } from "lucide-react";
import {
  createEmptyMobileSongSection,
  type MobileSongFormSection,
} from "../../lib/mobileSongUtils";
import {
  createSongDraft,
  updateDraftSection,
  reorderDraftSections,
  serializeSongDraft,
  sectionLabel,
} from "../../lib/songEditorUtils";
import { getSectionIntensity } from "../../lib/sectionIntensity";
import { PasteFullLyricsDialog } from "./PasteFullLyricsDialog";
import { SongSectionRow } from "./SongSectionRow";
import { SongBackgroundField } from "./SongBackgroundField";
import { VideoBackground } from "../live/VideoBackground";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { SongSectionFields } from "./SongSectionFields";
import {
  SongSectionSettings,
  SongSectionSettingsDisclosure,
} from "./SongSectionSettings";
import { useIsMobile } from "../ui/use-mobile";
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

export function SongEditor({ song }: { song?: Song }) {
  const { activeOrganizationId } = useOrganization();
  const { addSong, updateSong } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [draft, setDraft] = useState(() => createSongDraft(song));
  const initial = useRef(JSON.stringify(draft));
  const organization = useRef(activeOrganizationId);
  const allowNavigation = useRef(false);
  const [selectedId, setSelectedId] = useState(draft.sections[0]?.id ?? "");
  const [mobileOpenId, setMobileOpenId] = useState<string | null>(
    draft.sections[0]?.id ?? null,
  );
  const isMobile = useIsMobile();
  const scroll = useRef<HTMLDivElement>(null);
  const [pendingTag, setPendingTag] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [error, setError] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const selected =
    draft.sections.find((section) => section.id === selectedId) ??
    draft.sections[0];
  const tags = [
    ...new Set(
      draft.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
  const dirty =
    JSON.stringify(draft) !== initial.current || Boolean(pendingTag.trim());
  const blocker = useBlocker(
    () => !allowNavigation.current && (dirty || uploads > 0 || saving),
  );
  useBeforeUnload(
    useCallback(
      (event) => {
        if (!allowNavigation.current && (dirty || uploads > 0 || saving)) {
          event.preventDefault();
          event.returnValue = "";
        }
      },
      [dirty, uploads, saving],
    ),
  );
  const returnTo =
    typeof location.state?.returnTo === "string" &&
    /^\/songs(?:\?|$)/.test(location.state.returnTo)
      ? location.state.returnTo
      : "/songs";
  const patchSection = (id: string, patch: Partial<MobileSongFormSection>) =>
    setDraft((previous) => updateDraftSection(previous, id, patch));
  const moveSection = (from: number, to: number) =>
    setDraft((previous) => reorderDraftSections(previous, from, to));
  const onUploadBusy = useCallback(
    (busy: boolean) =>
      setUploads((count) => Math.max(0, count + (busy ? 1 : -1))),
    [],
  );
  const addSection = () => {
    const section = createEmptyMobileSongSection(
      crypto.randomUUID(),
      String(draft.sections.length + 1),
    );
    setDraft((previous) => ({
      ...previous,
      sections: [...previous.sections, section],
    }));
    setSelectedId(section.id);
    setMobileOpenId(section.id);
  };
  const commitTag = () => {
    if (pendingTag.trim()) {
      setDraft((previous) => ({
        ...previous,
        tags: [
          ...new Set(
            [...previous.tags.split(","), ...pendingTag.split(",")]
              .map((tag) => tag.trim())
              .filter(Boolean),
          ),
        ].join(", "),
      }));
      setPendingTag("");
    }
  };
  const effectiveUrl =
    selected?.backgroundVideoUrl || draft.backgroundVideoUrl || null;
  const intensity = selected ? getSectionIntensity(selected) : 50;
  const organizationChanged = organization.current !== activeOrganizationId;
  useEffect(() => {
    if (error || organizationChanged) scroll.current?.scrollTo({ top: 0 });
  }, [error, organizationChanged]);

  return (
    <DndProvider backend={HTML5Backend}>
      <form
        className="song-editor flex h-full min-h-0 min-w-0 flex-col md:gap-3 md:p-5"
        onSubmit={async (event) => {
          event.preventDefault();
          if (saving || uploads) return;
          if (!activeOrganizationId || organizationChanged) {
            setError(
              "Select the original organization before saving this draft.",
            );
            return;
          }
          setError("");
          try {
            const payload = serializeSongDraft({
              ...draft,
              tags: `${draft.tags},${pendingTag}`,
            });
            setSaving(true);
            if (song) await updateSong(song.id, payload);
            else await addSong(payload);
            allowNavigation.current = true;
            toast.success(song ? "Song updated" : "Song added");
            navigate(returnTo);
          } catch (failure) {
            setError(
              failure instanceof Error
                ? failure.message
                : "Could not save song",
            );
          } finally {
            setSaving(false);
          }
        }}
      >
        <div className="hidden shrink-0 items-center gap-2 text-xs text-muted-foreground md:flex">
          <Link
            to={returnTo}
            className="flex items-center gap-2 hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Song Library
          </Link>
          <span>/</span>
          <span className="font-medium text-foreground">
            {song ? "Edit song" : "Add song"}
          </span>
          {dirty && (
            <span className="ml-2 rounded bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
              Unsaved changes
            </span>
          )}
        </div>
        <header className="hidden shrink-0 items-center justify-between gap-3 md:flex">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold">
              {song ? draft.title || "Edit song" : "Add song"}
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {song ? "Edit song" : "Build a song with section-based lyrics"}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={saving}
              onClick={() => navigate(returnTo)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saving || uploads > 0 || organizationChanged}
            >
              {saving ? "Saving…" : song ? "Save changes" : "Save song"}
            </Button>
          </div>
        </header>
        <h1 className="sr-only md:hidden">{song ? "Edit song" : "Add song"}</h1>
        <div
          ref={scroll}
          className="song-editor-scroll min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-4 md:contents md:space-y-0"
        >
          {(error || organizationChanged) && (
            <p role="alert" className="shrink-0 text-sm text-destructive">
              {organizationChanged
                ? "Organization changed. Your draft is preserved; switch back to its organization to save."
                : error}
            </p>
          )}
          <fieldset
            disabled={saving || organizationChanged}
            className="grid min-w-0 shrink-0 gap-3 md:grid-cols-[1fr_1fr_1.6fr] md:rounded-xl md:border md:bg-card/60 md:p-3"
          >
            <div className="space-y-1.5">
              <Label htmlFor="song-title" className="text-sm md:text-xs">
                Song title
              </Label>
              <Input
                id="song-title"
                required
                value={draft.title}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    title: event.target.value,
                  }))
                }
                className="h-11 text-base md:h-9 md:text-sm"
                placeholder="Song title"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-artist" className="text-sm md:text-xs">
                Artist
              </Label>
              <Input
                id="song-artist"
                value={draft.artist}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    artist: event.target.value,
                  }))
                }
                className="h-11 text-base md:h-9 md:text-sm"
                placeholder="Artist"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-tags" className="text-sm md:text-xs">
                Tags
              </Label>
              <div className="flex min-h-11 min-w-0 flex-wrap items-center gap-1 rounded-md border bg-input-background px-2 py-1 dark:bg-input/30 md:min-h-9">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="flex max-w-full items-center gap-1 rounded-full bg-primary/10 pl-2 text-sm md:py-0.5 md:pr-2 md:text-xs"
                  >
                    <span className="truncate">{tag}</span>
                    <button
                      type="button"
                      className="flex size-11 shrink-0 items-center justify-center rounded-full md:size-auto"
                      aria-label={`Remove tag ${tag}`}
                      onClick={() =>
                        setDraft((previous) => ({
                          ...previous,
                          tags: tags.filter((item) => item !== tag).join(", "),
                        }))
                      }
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
                <input
                  id="song-tags"
                  className="min-h-9 min-w-20 flex-1 bg-transparent text-base outline-none md:min-h-6 md:text-xs"
                  value={pendingTag}
                  placeholder="Add tags…"
                  onChange={(event) => setPendingTag(event.target.value)}
                  onBlur={commitTag}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === ",") {
                      event.preventDefault();
                      commitTag();
                    }
                  }}
                />
              </div>
            </div>
          </fieldset>
          {isMobile ? (
            <fieldset
              disabled={saving || organizationChanged}
              className="min-w-0 space-y-4 md:hidden"
            >
              <SongBackgroundField
                compact
                id="song-background-url"
                label="Song background URL"
                value={draft.backgroundVideoUrl}
                onChange={(value) =>
                  setDraft((previous) => ({
                    ...previous,
                    backgroundVideoUrl: value,
                  }))
                }
                onUploadBusy={onUploadBusy}
              />
              <section aria-label="Song sections" className="min-w-0 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">Song sections</h2>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 px-3 text-sm"
                      onClick={() => setPasteOpen(true)}
                    >
                      Paste Full Lyrics
                    </Button>
                    <Button
                      type="button"
                      className="min-h-11 gap-1.5 px-3 text-sm"
                      onClick={addSection}
                    >
                      <Plus className="size-4" />
                      Add section
                    </Button>
                  </div>
                </div>
                <div className="space-y-2" data-section-list>
                  {draft.sections.map((section, index) => (
                    <SongSectionRow
                      key={section.id}
                      section={section}
                      index={index}
                      count={draft.sections.length}
                      selected={selectedId === section.id}
                      expandable
                      expanded={mobileOpenId === section.id}
                      disabled={saving || organizationChanged}
                      onSelect={() => {
                        setSelectedId(section.id);
                        setMobileOpenId((previous) =>
                          previous === section.id ? null : section.id,
                        );
                      }}
                      onTouchStart={() => {
                        setSelectedId(section.id);
                        setMobileOpenId(null);
                      }}
                      onMove={moveSection}
                      onRemove={() => setRemovingId(section.id)}
                    >
                      <SongSectionFields
                        section={section}
                        compact
                        disabled={saving || organizationChanged}
                        onChange={(patch) => patchSection(section.id, patch)}
                      />
                      <SongSectionSettingsDisclosure
                        section={section}
                        onChange={(patch) => patchSection(section.id, patch)}
                        onUploadBusy={onUploadBusy}
                      />
                    </SongSectionRow>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Drag a handle to reorder, or use a section’s menu.
                </p>
              </section>
            </fieldset>
          ) : (
            <fieldset
              disabled={saving || organizationChanged}
              className="song-editor-panels hidden min-h-0 min-w-0 flex-1 gap-3 md:grid"
            >
              <section
                aria-label="Song section order"
                className="min-h-0 min-w-0 overflow-y-auto rounded-xl border bg-card/60 p-3"
              >
                <h2 className="text-base font-bold">Song sections</h2>
                <p className="mb-3 mt-0.5 text-xs text-muted-foreground">
                  {draft.sections.length} sections · Drag to reorder
                </p>
                <div className="space-y-1.5">
                  {draft.sections.map((section, index) => (
                    <SongSectionRow
                      key={section.id}
                      section={section}
                      index={index}
                      count={draft.sections.length}
                      selected={selected?.id === section.id}
                      disabled={saving || organizationChanged}
                      onSelect={() => setSelectedId(section.id)}
                      onMove={moveSection}
                      onRemove={() => setRemovingId(section.id)}
                    />
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 flex-1 text-xs"
                    onClick={addSection}
                  >
                    <Plus className="size-3.5" />
                    Add section
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 flex-1 text-xs"
                    onClick={() => setPasteOpen(true)}
                  >
                    Paste Full Lyrics
                  </Button>
                </div>
              </section>
              <section
                aria-label="Selected section editor"
                className="flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto rounded-xl border bg-card/60 p-4"
              >
                {selected && (
                  <>
                    <h2 className="text-lg font-bold">
                      {sectionLabel(selected)}
                    </h2>
                    <SongSectionFields
                      section={selected}
                      onChange={(patch) => patchSection(selected.id, patch)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={draft.sections.length <= 1}
                      className="h-8 self-start px-2 text-xs text-destructive hover:text-destructive"
                      onClick={() => setRemovingId(selected.id)}
                    >
                      <Trash2 className="size-3.5" />
                      Remove section
                    </Button>
                  </>
                )}
              </section>
              <aside
                aria-label="Song backgrounds"
                className="min-h-0 min-w-0 overflow-y-auto rounded-xl border bg-card/60 p-3"
              >
                <details open>
                  <summary className="flex cursor-pointer list-none items-center justify-between text-base font-bold">
                    Background
                    <ChevronDown className="size-4" />
                  </summary>
                  <div className="space-y-4 pt-4">
                    <details open className="space-y-2">
                      <summary className="cursor-pointer text-xs font-semibold">
                        Song default background
                      </summary>
                      <p className="text-[11px] text-muted-foreground">
                        Video used unless a section overrides it.
                      </p>
                      <SongBackgroundField
                        id="song-background-url"
                        label="Song background URL"
                        value={draft.backgroundVideoUrl}
                        onChange={(value) =>
                          setDraft((previous) => ({
                            ...previous,
                            backgroundVideoUrl: value,
                          }))
                        }
                        onUploadBusy={onUploadBusy}
                      />
                    </details>
                    {selected && (
                      <details open className="space-y-2 border-t pt-3">
                        <summary className="cursor-pointer text-xs font-semibold">
                          Section background · {sectionLabel(selected)}
                        </summary>
                        <p className="text-[11px] text-muted-foreground">
                          Only applies to the selected section.
                        </p>
                        <SongSectionSettings
                          key={selected.id}
                          section={selected}
                          onChange={(patch) => patchSection(selected.id, patch)}
                          onUploadBusy={onUploadBusy}
                        />
                      </details>
                    )}
                    <div className="space-y-2 border-t pt-3">
                      <h3 className="text-xs font-semibold">
                        Background preview
                      </h3>
                      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-black text-white">
                        {effectiveUrl ? (
                          <>
                            <VideoBackground
                              videoUrl={effectiveUrl}
                              intensity={intensity}
                            />
                            <p className="relative z-10 whitespace-pre-wrap p-4 text-center text-sm font-semibold drop-shadow-md">
                              {selected?.lyrics
                                .split("\n")
                                .slice(0, 2)
                                .join("\n") || "Background preview"}
                            </p>
                          </>
                        ) : (
                          <div className="text-center text-xs text-white/60">
                            <Video className="mx-auto mb-2 size-5" />
                            No background selected
                          </div>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        {selected?.backgroundVideoUrl
                          ? "Section override"
                          : draft.backgroundVideoUrl
                            ? "Inherited song default"
                            : "No video background"}{" "}
                        · MP4, WebM, MOV · up to 20 MB
                      </p>
                    </div>
                  </div>
                </details>
              </aside>
            </fieldset>
          )}
        </div>
        <footer
          className="sticky bottom-0 z-10 grid shrink-0 grid-cols-[1fr_2fr] gap-2 border-t bg-background/95 px-4 pt-3 backdrop-blur-md md:hidden"
          style={{ paddingBottom: "max(12px,env(safe-area-inset-bottom))" }}
        >
          <Button
            type="button"
            variant="outline"
            className="h-11 text-base"
            disabled={saving}
            onClick={() => navigate(returnTo)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="h-11 text-base"
            disabled={saving || uploads > 0 || organizationChanged}
          >
            {saving ? "Saving…" : song ? "Save changes" : "Save song"}
          </Button>
        </footer>
        <PasteFullLyricsDialog
          open={pasteOpen}
          onOpenChange={setPasteOpen}
          disabled={saving || organizationChanged || uploads > 0}
          sectionCount={draft.sections.length}
          onImport={(parsed, replace) => {
            const sections = parsed.map((section) => ({
              ...createEmptyMobileSongSection(crypto.randomUUID()),
              ...section,
            }));
            setDraft((previous) => ({
              ...previous,
              sections: replace
                ? sections
                : [...previous.sections, ...sections],
            }));
            setSelectedId(sections[0].id);
            setMobileOpenId(sections[0].id);
          }}
        />
        <AlertDialog open={blocker.state === "blocked"}>
          <AlertDialogContent className="song-editor-dialog [&_button]:min-h-11 md:[&_button]:min-h-9">
            <AlertDialogHeader>
              <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
              <AlertDialogDescription>
                Your song draft has not been saved.
                {uploads > 0 ? " An upload is still in progress." : ""}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                onClick={() => {
                  if (blocker.state === "blocked") blocker.reset();
                }}
              >
                Keep editing
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (blocker.state === "blocked") blocker.proceed();
                }}
              >
                Discard changes
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog
          open={Boolean(removingId)}
          onOpenChange={(open) => {
            if (!open) setRemovingId(null);
          }}
        >
          <AlertDialogContent className="song-editor-dialog [&_button]:min-h-11 md:[&_button]:min-h-9">
            <AlertDialogHeader>
              <AlertDialogTitle>Remove section?</AlertDialogTitle>
              <AlertDialogDescription>
                The section’s lyrics and background override will be removed
                from this draft.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep section</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  const id = removingId;
                  setDraft((previous) => ({
                    ...previous,
                    sections: previous.sections.filter(
                      (section) => section.id !== id,
                    ),
                  }));
                  if (selectedId === id)
                    setSelectedId(
                      draft.sections.find((section) => section.id !== id)?.id ??
                        "",
                    );
                  if (mobileOpenId === id) setMobileOpenId(null);
                  setRemovingId(null);
                }}
              >
                Remove section
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </form>
    </DndProvider>
  );
}

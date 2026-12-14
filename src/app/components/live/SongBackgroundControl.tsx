import { useState } from "react";
import { ImageIcon, RotateCcw, Trash2 } from "lucide-react";
import type { Song } from "../../contexts/AppContext";
import type {
  WorkspaceCue,
  PresentationState,
} from "../../lib/presentationWorkspace";
import {
  getTakenSongBackground,
  type SongBackgroundChoice,
} from "../../lib/liveSongBackground";
import { AssetPicker } from "../assets/AssetPicker";
import { CuePreview } from "./PresentationPreview";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Button } from "../ui/button";
import { toast } from "sonner";

export function SongBackgroundControl({
  song,
  cue,
  songs,
  state,
  organizationId,
  choice,
  onApply,
  onSaveDefault,
}: {
  song: Song;
  cue: WorkspaceCue;
  songs: Song[];
  state: PresentationState;
  organizationId: string | null;
  choice: SongBackgroundChoice;
  onApply: (choice: SongBackgroundChoice) => void;
  onSaveDefault: (url: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [allAssets, setAllAssets] = useState(false);
  const [draft, setDraft] = useState<SongBackgroundChoice>(choice);
  const [saveDefault, setSaveDefault] = useState(false);
  const [saving, setSaving] = useState(false);
  const hasDefault = !!(
    song.backgroundVideoUrl ||
    song.sections.some((section) => section.backgroundVideoUrl)
  );
  const label =
    choice.mode === "black"
      ? "Black"
      : choice.mode === "video"
        ? "Session"
        : hasDefault
          ? "Default"
          : "None";
  return (
    <>
      <Popover
        open={open}
        onOpenChange={(value) => {
          if (pickerOpen || saving) return;
          if (value) {
            setDraft(choice);
            setSaveDefault(false);
          }
          setOpen(value);
        }}
      >
        <PopoverTrigger
          aria-label={`Song background: ${label}`}
          className="inline-flex h-7 items-center gap-1.5 rounded-lg border bg-card/70 px-2 text-[11px] font-medium hover:bg-accent"
        >
          <ImageIcon className="size-3.5" />
          Background: {label}
          <span className="text-primary">
            {choice.mode === "black" ||
            (!hasDefault && choice.mode === "default")
              ? "Add"
              : "Change"}
          </span>
        </PopoverTrigger>
        <PopoverContent
          className="max-h-[var(--radix-popover-content-available-height)] w-[min(360px,calc(100vw-2rem))] space-y-3 overflow-y-auto p-3"
          collisionPadding={16}
          onInteractOutside={(event) => {
            if (pickerOpen) event.preventDefault();
          }}
        >
          <div>
            <h3 className="text-sm font-bold">Song background</h3>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {song.title}
            </p>
          </div>
          <CuePreview
            cue={cue}
            state={state}
            songs={songs}
            backgroundOverride={getTakenSongBackground(
              song,
              cue.sectionId,
              draft,
            )}
          />
          <p className="text-[10px] text-muted-foreground">
            Preview only. Live output changes when you take this cue.
          </p>
          {state.forceSolidBackground && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400">
              Force solid background is enabled in Output settings.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              disabled={saving}
              onClick={() => {
                setAllAssets(false);
                setPickerOpen(true);
              }}
            >
              <ImageIcon className="size-3.5" />
              {draft.mode === "video" || hasDefault ? "Change" : "Add"}{" "}
              background
            </Button>
            <button
              disabled={saving}
              className="text-xs text-primary hover:underline"
              onClick={() => {
                setAllAssets(true);
                setPickerOpen(true);
              }}
            >
              Browse All Assets
            </button>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs"
              disabled={saving}
              onClick={() => {
                setDraft({ mode: "black" });
                setSaveDefault(false);
              }}
            >
              <Trash2 className="size-3" />
              Remove
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs"
              disabled={saving}
              onClick={() => {
                setDraft({ mode: "default" });
                setSaveDefault(false);
              }}
            >
              <RotateCcw className="size-3" />
              Reset to default
            </Button>
          </div>
          <div className="space-y-2 border-t pt-3">
            <p className="text-[11px] text-muted-foreground">
              {draft.mode === "black"
                ? "Plain black for this song, including section backgrounds."
                : draft.mode === "default"
                  ? "Restores the original song and section backgrounds."
                  : "Applies to this song for the current session."}
            </p>
            {draft.mode === "video" && (
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={saveDefault}
                  disabled={saving}
                  onChange={(event) => setSaveDefault(event.target.checked)}
                  className="accent-primary"
                />
                Also save as song default
              </label>
            )}
            {saveDefault && (
              <p className="text-[10px] text-muted-foreground">
                Section overrides are preserved. The current broadcast stays
                unchanged.
              </p>
            )}
            <Button
              size="sm"
              className="h-8 w-full text-xs"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  if (saveDefault && draft.mode === "video")
                    await onSaveDefault(draft.url);
                  onApply(draft);
                  setOpen(false);
                } catch (error) {
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "Could not save background",
                  );
                } finally {
                  setSaving(false);
                }
              }}
            >
              {saving ? "Saving…" : "Apply to preview"}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      <AssetPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        organizationId={organizationId}
        type="video"
        backgroundsOnly={!allAssets}
        currentUrl={draft.mode === "video" ? draft.url : undefined}
        onSelect={(asset) => {
          setDraft({ mode: "video", url: asset.url });
          setSaveDefault(false);
        }}
      />
    </>
  );
}

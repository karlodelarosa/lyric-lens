import { useRef, useState } from "react";
import { useOrganization } from "@frontend/contexts/OrganizationContext";
import {
  SONG_BACKGROUND_VIDEO_ACCEPT,
  SONG_BACKGROUND_VIDEO_MAX_BYTES,
  uploadSongBackgroundVideo,
} from "@frontend/lib/api/songs";
import { AssetPicker } from "../assets/AssetPicker";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  FolderOpen,
  Upload,
  RotateCcw,
  ImageIcon,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";

export function SongBackgroundField({
  id,
  label,
  value,
  onChange,
  onUploadBusy,
  inherit = false,
  compact = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onUploadBusy: (busy: boolean) => void;
  inherit?: boolean;
  compact?: boolean;
}) {
  const { activeOrganizationId } = useOrganization();
  const input = useRef<HTMLInputElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  return (
    <div className="min-w-0 space-y-2">
      {compact && (
        <div className="flex min-w-0 items-center gap-3 rounded-lg border bg-card/70 p-3">
          <ImageIcon className="size-5 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              {inherit ? "Section background" : "Background"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {value ? "Video selected" : inherit ? "Use song default" : "None"}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11 shrink-0 px-2 text-sm text-primary"
            disabled={uploading}
            onClick={() => setPickerOpen(true)}
          >
            {value ? "Change asset" : "Choose asset"}
          </Button>
        </div>
      )}
      {compact && (
        <button
          type="button"
          className="flex min-h-11 w-full items-center justify-between px-1 text-xs text-muted-foreground"
          aria-expanded={advanced}
          onClick={() => setAdvanced((open) => !open)}
        >
          Upload, URL & reset
          <ChevronDown className={`size-4 ${advanced ? "rotate-180" : ""}`} />
        </button>
      )}
      {(!compact || advanced) && (
        <>
          <Label htmlFor={id} className="text-xs">
            {label}
          </Label>
          <Input
            id={id}
            type="url"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={
              inherit
                ? "Inherit song background"
                : "https://example.com/background.mp4"
            }
            className={compact ? "h-11 text-base" : "h-8 text-xs"}
          />
          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-11 gap-1.5 px-2 text-xs md:h-8"
              disabled={uploading}
              onClick={() => setPickerOpen(true)}
            >
              <FolderOpen className="size-3.5" />
              Choose background
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-11 gap-1.5 px-2 text-xs md:h-8"
              disabled={uploading || !activeOrganizationId}
              onClick={() => input.current?.click()}
            >
              <Upload className="size-3.5" />
              {uploading ? "Uploading…" : "Upload"}
            </Button>
            {value && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-11 gap-1 px-2 text-xs md:h-8"
                disabled={uploading}
                onClick={() => onChange("")}
              >
                <RotateCcw className="size-3" />
                {inherit ? "Reset to song" : "Remove"}
              </Button>
            )}
          </div>
        </>
      )}
      <input
        ref={input}
        type="file"
        accept={SONG_BACKGROUND_VIDEO_ACCEPT}
        aria-label={`Upload ${label.toLowerCase()}`}
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file || !activeOrganizationId) return;
          if (!file.size || file.size > SONG_BACKGROUND_VIDEO_MAX_BYTES) {
            toast.error("Choose a video up to 20 MB");
            return;
          }
          if (
            !(
              file.type.startsWith("video/") ||
              /\.(mp4|webm|mov)$/i.test(file.name)
            )
          ) {
            toast.error("Choose an MP4, WebM, or MOV video");
            return;
          }
          setUploading(true);
          onUploadBusy(true);
          try {
            const { slide } = await uploadSongBackgroundVideo(
              activeOrganizationId,
              file,
            );
            if (slide.type !== "video") throw new Error("Expected video");
            onChange(slide.url);
            toast.success("Background uploaded");
          } catch {
            toast.error("Could not upload background video");
          } finally {
            setUploading(false);
            onUploadBusy(false);
          }
        }}
      />
      <AssetPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        organizationId={activeOrganizationId}
        type="video"
        backgroundsOnly
        allowBrowseAll
        currentUrl={value}
        onSelect={(asset) => onChange(asset.url)}
      />
    </div>
  );
}

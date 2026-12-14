import { useState } from "react";
import { Settings2, ChevronDown } from "lucide-react";
import type { MobileSongFormSection } from "../../lib/mobileSongUtils";
import {
  DEFAULT_SECTION_INTENSITY,
  getSectionIntensity,
} from "../../lib/sectionIntensity";
import { SongBackgroundField } from "./SongBackgroundField";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Slider } from "../ui/slider";

export function SongSectionSettings({
  section,
  onChange,
  onUploadBusy,
  compact = false,
}: {
  section: MobileSongFormSection;
  onChange: (patch: Partial<MobileSongFormSection>) => void;
  onUploadBusy: (busy: boolean) => void;
  compact?: boolean;
}) {
  const intensity = getSectionIntensity(section);
  const id = `${section.id}-intensity`;
  return (
    <div className="space-y-3">
      <SongBackgroundField
        id={`background-${section.id}`}
        label="Section background URL"
        value={section.backgroundVideoUrl ?? ""}
        onChange={(value) => onChange({ backgroundVideoUrl: value || null })}
        onUploadBusy={onUploadBusy}
        inherit
        compact={compact}
      />
      <div className="space-y-2">
        <Label htmlFor={id} className={compact ? "text-sm" : "text-xs"}>
          Intensity · {intensity}%
        </Label>
        <Select
          value={section.intensity === null ? "auto" : "custom"}
          onValueChange={(value) =>
            onChange({ intensity: value === "auto" ? null : intensity })
          }
        >
          <SelectTrigger
            id={id}
            className={compact ? "h-11 w-full text-base" : "h-8 w-full text-xs"}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">
              Auto ({DEFAULT_SECTION_INTENSITY[section.type]}%)
            </SelectItem>
            <SelectItem value="custom">Custom ({intensity}%)</SelectItem>
          </SelectContent>
        </Select>
        {section.intensity !== null && (
          <Slider
            aria-label="Section background intensity"
            min={0}
            max={100}
            step={1}
            value={[intensity]}
            onValueChange={([value]) => onChange({ intensity: value })}
            className="py-3"
          />
        )}
      </div>
    </div>
  );
}
export function SongSectionSettingsDisclosure(
  props: Omit<Parameters<typeof SongSectionSettings>[0], "compact">,
) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border bg-background/50">
      <button
        type="button"
        aria-expanded={open}
        className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left"
        onClick={() => setOpen((value) => !value)}
      >
        <Settings2 className="size-5 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Section settings</span>
          <span className="block text-xs text-muted-foreground">
            Background override, intensity
          </span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="border-t p-3">
          <SongSectionSettings {...props} compact />
        </div>
      )}
    </div>
  );
}

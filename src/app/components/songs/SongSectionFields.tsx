import { MobileLyricsEditor } from "./MobileLyricsEditor";
import type { MobileSongFormSection } from "../../lib/mobileSongUtils";
import { SONG_SECTION_OPTIONS } from "../../lib/songEditorUtils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { cn } from "../../lib/utils";

export function SongSectionFields({
  section,
  onChange,
  compact = false,
  disabled = false,
}: {
  section: MobileSongFormSection;
  onChange: (patch: Partial<MobileSongFormSection>) => void;
  compact?: boolean;
  disabled?: boolean;
}) {
  const prefix = `section-${section.id}`;
  return (
    <div
      className={compact ? "space-y-3" : "flex min-h-0 flex-1 flex-col gap-3"}
    >
      <div className="grid min-w-0 grid-cols-2 gap-3">
        <div className="min-w-0 space-y-1.5">
          <Label
            htmlFor={`${prefix}-type`}
            className={compact ? "text-sm" : "text-xs"}
          >
            Section type
          </Label>
          <Select
            value={section.type}
            onValueChange={(value) =>
              onChange({ type: value as MobileSongFormSection["type"] })
            }
          >
            <SelectTrigger
              id={`${prefix}-type`}
              className={cn(
                "w-full min-w-0",
                compact ? "h-11 text-base" : "h-8 text-xs",
              )}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SONG_SECTION_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label
            htmlFor={`${prefix}-number`}
            className={compact ? "text-sm" : "text-xs"}
          >
            Section number
          </Label>
          <Input
            id={`${prefix}-number`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={section.number}
            onChange={(event) => onChange({ number: event.target.value })}
            className={cn(
              "min-w-0",
              compact ? "h-11 text-base" : "h-8 text-xs",
            )}
            placeholder="Optional"
          />
        </div>
      </div>
      <Label
        htmlFor={`${prefix}-lyrics`}
        className={compact ? "block text-sm" : "text-xs"}
      >
        Lyrics
      </Label>
      {compact ? (
        <MobileLyricsEditor
          section={section}
          disabled={disabled}
          onChange={(lyrics) => onChange({ lyrics })}
        />
      ) : (
        <Textarea
          id={`${prefix}-lyrics`}
          value={section.lyrics}
          onChange={(event) => onChange({ lyrics: event.target.value })}
          className="min-h-64 flex-1 resize-none text-sm leading-6"
          placeholder="Enter lyrics for this section…"
        />
      )}
    </div>
  );
}

import { useRef } from "react";
import type { MobileSongFormSection } from "../../lib/mobileSongUtils";
import { sectionLabel } from "../../lib/songEditorUtils";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";

export function MobileLyricsEditor({
  section,
  disabled,
  onChange,
}: {
  section: MobileSongFormSection;
  disabled: boolean;
  onChange: (lyrics: string) => void;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  const label = sectionLabel(section);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          id={`section-${section.id}-lyrics`}
          disabled={disabled}
          aria-label={`Edit lyrics for ${label}`}
          className="block min-h-36 w-full rounded-md border bg-input-background p-3 text-left text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          <span className="mb-2 block text-xs font-medium text-primary">
            Tap to edit lyrics
          </span>
          <span className="line-clamp-6 whitespace-pre-wrap break-words leading-6">
            {section.lyrics || "Enter lyrics for this section…"}
          </span>
        </button>
      </DialogTrigger>
      <DialogContent
        className="mobile-lyrics-dialog flex h-[85dvh] flex-col gap-0 p-0 [&>button]:hidden"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          input.current?.focus();
        }}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2">
          <DialogTitle className="truncate text-base">{label}</DialogTitle>
          <DialogClose asChild>
            <Button type="button" variant="ghost" className="min-h-11">
              Done
            </Button>
          </DialogClose>
        </header>
        <DialogDescription className="sr-only">
          Edit lyrics. Changes stay in your song draft when you tap Done. Save
          the song from the main form.
        </DialogDescription>
        <Textarea
          ref={input}
          aria-label={`Lyrics for ${label}`}
          value={section.lyrics}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="focused-lyrics-input min-h-0 flex-1 resize-none rounded-none border-0 p-4 text-base leading-7 focus-visible:ring-0"
          placeholder="Enter lyrics for this section…"
        />
      </DialogContent>
    </Dialog>
  );
}

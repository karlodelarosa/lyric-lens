import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  parseFullLyrics,
  type ParsedLyricsSection,
} from "../../lib/fullLyrics";
import { SONG_SECTION_OPTIONS, sectionLabel } from "../../lib/songEditorUtils";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";

const examples = SONG_SECTION_OPTIONS.map(
  (option) => `[${option.label} 1]`,
).join("\n");
const sample =
  "[Verse 1]\nFirst lyric line\nSecond lyric line\n\n[Chorus]\nChorus lyric line\n\n[Verse 2]\nNext verse lyric line";

export function PasteFullLyricsDialog({
  open,
  onOpenChange,
  disabled,
  sectionCount,
  onImport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled: boolean;
  sectionCount: number;
  onImport: (sections: ParsedLyricsSection[], replace: boolean) => void;
}) {
  const guide = useRef<HTMLDetailsElement>(null);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<ParsedLyricsSection[] | null>(null);
  const [error, setError] = useState("");
  const [confirmReplace, setConfirmReplace] = useState(false);
  const close = () => {
    onOpenChange(false);
    setText("");
    setPreview(null);
    setError("");
    setConfirmReplace(false);
  };
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Example copied");
    } catch {
      toast.error("Could not copy. Select and copy the example text instead.");
    }
  };
  const importLyrics = (replace: boolean) => {
    if (!preview || disabled) return;
    onImport(preview, replace);
    close();
  };
  const previewLyrics = () => {
    try {
      setPreview(parseFullLyrics(text));
      setError("");
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Could not parse lyrics.",
      );
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogContent className="mobile-lyrics-dialog flex max-h-[85dvh] flex-col gap-3 overflow-hidden p-4 sm:max-w-2xl md:p-6 [&_button]:min-h-11 md:[&_button]:min-h-9">
        <div className="flex shrink-0 items-center justify-between gap-2 pr-10">
          <DialogHeader className="min-w-0 text-left">
            <DialogTitle className="text-base md:text-lg">
              {confirmReplace
                ? "Replace all existing sections?"
                : preview
                  ? "Preview lyrics import"
                  : "Paste Full Lyrics"}
            </DialogTitle>
            <DialogDescription
              className={!preview ? "sr-only md:not-sr-only" : undefined}
            >
              {confirmReplace
                ? `This removes all ${sectionCount} existing sections, including their lyrics and background overrides, from this draft. You must still save the song.`
                : "Paste lyrics with bracketed headings, then review the sections before importing."}
            </DialogDescription>
          </DialogHeader>
          {!preview && (
            <Button
              type="button"
              size="sm"
              className="md:hidden"
              disabled={disabled}
              onClick={previewLyrics}
            >
              Preview
            </Button>
          )}
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
          {!preview ? (
            <>
              <details
                ref={guide}
                className="min-h-0 min-w-0 shrink-0 overflow-y-auto rounded-md border p-3 text-sm max-md:max-h-[30%]"
              >
                <summary className="cursor-pointer font-medium">
                  Supported headings and examples
                </summary>
                <div className="mt-3 space-y-3">
                  <p>
                    Put each heading on its own line. Headings ignore case and
                    accept optional whole-number suffixes, such as [Verse 2].
                    Pre-chorus also accepts [Pre Chorus] and [Pre_Chorus].
                  </p>
                  <pre className="whitespace-pre-wrap rounded bg-muted p-3 text-xs">
                    {examples}
                  </pre>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void copy(examples)}
                  >
                    Copy headings
                  </Button>
                  <pre className="whitespace-pre-wrap rounded bg-muted p-3 text-xs">
                    {sample}
                  </pre>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void copy(sample)}
                  >
                    Copy lyric example
                  </Button>
                  <p>
                    Each nonblank line becomes a lyric element. With one valid
                    heading, all lyrics go into Verse 1. With multiple headings,
                    order, numbering and repeated sections are kept. Empty
                    sections are rejected. Add a heading before any opening
                    lyrics when using multiple headings. Unrecognized headings
                    remain lyric text.
                  </p>
                </div>
              </details>
              <div className="flex min-h-0 flex-1 flex-col gap-2 md:space-y-2">
                <Label
                  className="sr-only md:not-sr-only"
                  htmlFor="full-song-lyrics"
                >
                  Full lyrics
                </Label>
                <Textarea
                  id="full-song-lyrics"
                  rows={12}
                  className="focused-lyrics-input min-h-0 flex-1 resize-none text-base leading-6 md:min-h-64 md:max-h-[40dvh] md:flex-none md:text-sm"
                  onFocus={() => {
                    if (guide.current) guide.current.open = false;
                  }}
                  value={text}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "full-lyrics-error" : undefined}
                  onChange={(event) => {
                    setText(event.target.value);
                    setError("");
                  }}
                  placeholder={sample}
                />
                {error && (
                  <p
                    id="full-lyrics-error"
                    role="alert"
                    className="max-h-20 shrink-0 overflow-y-auto text-sm text-destructive"
                  >
                    {error}
                  </p>
                )}
              </div>
            </>
          ) : (
            <section aria-label="Import preview" className="min-w-0 space-y-3">
              <p className="text-sm text-muted-foreground">
                {preview.length} sections ·{" "}
                {preview.reduce(
                  (count, section) => count + section.lyrics.split("\n").length,
                  0,
                )}{" "}
                lyric elements
              </p>
              {preview.map((section, index) => (
                <div key={index} className="rounded-md border p-3">
                  <h3 className="text-sm font-semibold">
                    {index + 1}. {sectionLabel(section)}
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                    {section.lyrics}
                  </p>
                </div>
              ))}
            </section>
          )}
        </div>
        <DialogFooter
          className={
            preview
              ? "shrink-0 flex-wrap max-md:grid max-md:grid-cols-2"
              : "hidden shrink-0 flex-wrap md:flex"
          }
        >
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          {confirmReplace ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmReplace(false)}
              >
                Back to preview
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={disabled}
                onClick={() => importLyrics(true)}
              >
                Confirm replace
              </Button>
            </>
          ) : preview ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPreview(null)}
              >
                Edit pasted lyrics
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={disabled}
                onClick={() => setConfirmReplace(true)}
              >
                Replace existing
              </Button>
              <Button
                type="button"
                disabled={disabled}
                onClick={() => importLyrics(false)}
              >
                Append sections
              </Button>
            </>
          ) : (
            <Button type="button" disabled={disabled} onClick={previewLyrics}>
              Preview import
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

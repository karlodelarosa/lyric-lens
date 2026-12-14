import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "./ui/alert-dialog";

/** Keeps destructive requests reviewable, pending, and retryable in the app. */
export function useDeleteConfirmation({
  kind,
  description,
  onDelete,
}: {
  kind: string;
  description: string;
  onDelete: (id: string) => Promise<void>;
}) {
  const [target, setTarget] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requestDelete = (id: string, name: string) => {
    setError("");
    setTarget({ id, name });
  };
  const confirm = async () => {
    if (!target || busy) return;
    setBusy(true);
    setError("");
    try {
      await onDelete(target.id);
      setTarget(null);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : `Could not delete this ${kind}. Please try again.`,
      );
    } finally {
      setBusy(false);
    }
  };
  const dialog = (
    <AlertDialog
      open={!!target}
      onOpenChange={(open) => {
        if (!open && !busy) setTarget(null);
      }}
    >
      <AlertDialogContent
        className="gap-4 p-5 sm:max-w-sm"
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <AlertDialogHeader className="text-left">
          <span className="mb-1 flex size-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <Trash2 className="size-4" />
          </span>
          <AlertDialogTitle className="text-base">
            Delete {kind}?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs leading-relaxed">
            <span className="mb-2 block break-words font-semibold text-foreground">
              {target?.name}
            </span>
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel className="h-8 text-xs" disabled={busy}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            className="h-8 bg-destructive text-xs text-white hover:bg-destructive/90"
            disabled={busy}
            onClick={(event) => {
              event.preventDefault();
              void confirm();
            }}
          >
            {busy ? "Deleting…" : `Delete ${kind}`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return { requestDelete, dialog };
}

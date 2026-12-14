import { useTouchSectionReorder } from "../../lib/useTouchSectionReorder";
import { useRef, type ReactNode } from "react";
import { useDrag, useDrop } from "react-dnd";
import {
  GripVertical,
  MoreHorizontal,
  ArrowUp,
  ArrowDown,
  Trash2,
  ChevronDown,
} from "lucide-react";
import type { MobileSongFormSection } from "../../lib/mobileSongUtils";
import { sectionLabel } from "../../lib/songEditorUtils";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "../ui/dropdown-menu";
import { cn } from "../../lib/utils";

export function SongSectionRow({
  section,
  index,
  count,
  selected,
  onSelect,
  onMove,
  onRemove,
  expandable = false,
  expanded = false,
  disabled = false,
  onTouchStart,
  children,
}: {
  expandable?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  onTouchStart?: () => void;
  children?: ReactNode;
  section: MobileSongFormSection;
  index: number;
  count: number;
  selected: boolean;
  onSelect: () => void;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [{ dragging }, drag, preview] = useDrag({
    type: "SONG_SECTION",
    canDrag: !disabled,
    item: { index },
    collect: (monitor) => ({ dragging: monitor.isDragging() }),
  });
  const [, drop] = useDrop({
    accept: "SONG_SECTION",
    hover: (item: { index: number }) => {
      if (disabled) return;
      if (item.index !== index) {
        onMove(item.index, index);
        item.index = index;
      }
    },
  });
  const touch = useTouchSectionReorder(
    row,
    expandable && !disabled,
    onMove,
    onTouchStart,
  );
  preview(drop(row));
  return (
    <div
      ref={row}
      data-song-section-row={section.id}
      className={cn(
        "rounded-lg border",
        expandable ? "rounded-xl bg-card/70 p-3" : "px-1.5 py-1.5",
        !expandable && selected ? "border-primary/50 bg-primary/15" : "bg-card",
        expandable && expanded && "border-primary/40",
        (dragging || touch.dragging) && "opacity-60 ring-2 ring-primary/40",
      )}
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          ref={(node) => {
            drag(node);
          }}
          disabled={disabled}
          onPointerDown={touch.onPointerDown}
          style={expandable ? { touchAction: "none" } : undefined}
          aria-label={`Drag ${sectionLabel(section)}; use the section menu for keyboard reordering`}
          className={cn(
            "cursor-grab rounded text-muted-foreground",
            expandable
              ? "flex size-11 shrink-0 items-center justify-center"
              : "p-1",
          )}
        >
          <GripVertical className="size-4" />
        </button>
        <button
          type="button"
          onClick={onSelect}
          aria-expanded={expandable ? expanded : undefined}
          aria-pressed={expandable ? undefined : selected}
          disabled={disabled}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2 py-1 text-left font-medium",
            expandable ? "min-h-11 text-base" : "text-sm",
          )}
        >
          {expandable && (
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
              {index + 1}
            </span>
          )}
          <span className="min-w-0 flex-1 truncate">
            {sectionLabel(section)}
          </span>
          {expandable && (
            <ChevronDown
              className={cn("size-4 shrink-0", expanded && "rotate-180")}
            />
          )}
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger
            type="button"
            disabled={disabled}
            className={cn(
              "flex shrink-0 items-center justify-center rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              expandable ? "size-11" : "size-7",
            )}
            aria-label={`Actions for ${sectionLabel(section)}`}
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className={expandable ? "song-mobile-menu" : undefined}
          >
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
            <DropdownMenuItem
              variant="destructive"
              disabled={count <= 1}
              onSelect={onRemove}
            >
              <Trash2 className="size-4" />
              Remove section
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {expandable && expanded && (
        <div className="space-y-4 pt-3">{children}</div>
      )}
    </div>
  );
}

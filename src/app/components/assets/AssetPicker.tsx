import { filterPickerAssets } from "@backend/domain/assets/assetUsage";
import { useEffect, useMemo, useState } from "react";
import {
  getUploadedAssets,
  type UploadedAsset,
} from "@frontend/lib/api/assets";
import { Search, Film, ImageIcon, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Button } from "../ui/button";

export function AssetPicker({
  open,
  onOpenChange,
  organizationId,
  type,
  currentUrl,
  backgroundsOnly = false,
  allowBrowseAll = false,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string | null;
  type?: "image" | "video";
  currentUrl?: string;
  backgroundsOnly?: boolean;
  allowBrowseAll?: boolean;
  onSelect: (asset: UploadedAsset) => void;
}) {
  const [assets, setAssets] = useState<UploadedAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [retry, setRetry] = useState(0);
  const [browseAll, setBrowseAll] = useState(false);
  const filterBackgrounds = backgroundsOnly && !browseAll;
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setAssets([]);
    setError("");
    setSearch("");
    setBrowseAll(false);
    if (!organizationId) {
      setError("Select an organization to browse uploaded files.");
      return;
    }
    setLoading(true);
    void getUploadedAssets(organizationId)
      .then((result) => {
        if (!cancelled) setAssets(result.assets);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load uploaded files.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, organizationId, retry]);
  const filtered = useMemo(
    () =>
      filterPickerAssets(assets, {
        type,
        backgroundsOnly: filterBackgrounds,
        search,
      }),
    [assets, type, filterBackgrounds, search],
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="asset-picker-dialog flex max-h-[85dvh] min-w-0 flex-col gap-3 p-4 sm:max-w-2xl [&>button]:size-11 md:[&>button]:size-7">
        <DialogHeader>
          <DialogTitle className="text-lg">
            {filterBackgrounds
              ? "Choose a background"
              : `Choose uploaded ${type === "video" ? "video" : "asset"}`}
          </DialogTitle>
          <DialogDescription>
            {filterBackgrounds
              ? "Choose a video tagged Background in Uploaded files."
              : "Select an existing file to reuse its URL. No duplicate upload is created."}
          </DialogDescription>
        </DialogHeader>
        {backgroundsOnly && allowBrowseAll && (
          <div
            className="flex shrink-0 gap-1 rounded-lg bg-muted p-1"
            role="group"
            aria-label="Asset category"
          >
            <Button
              type="button"
              variant={browseAll ? "ghost" : "secondary"}
              aria-pressed={!browseAll}
              className="min-h-11 flex-1 text-xs md:min-h-8"
              onClick={() => setBrowseAll(false)}
            >
              Backgrounds
            </Button>
            <Button
              type="button"
              variant={browseAll ? "secondary" : "ghost"}
              aria-pressed={browseAll}
              className="min-h-11 flex-1 text-xs md:min-h-8"
              onClick={() => setBrowseAll(true)}
            >
              Browse All Assets
            </Button>
          </div>
        )}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search uploaded assets"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search file name or category…"
            className="h-11 pl-9 text-base md:h-9 md:text-sm"
          />
        </div>
        <div className="min-h-0 overflow-y-auto">
          {loading ? (
            <p
              role="status"
              className="p-8 text-center text-sm text-muted-foreground"
            >
              Loading uploaded files…
            </p>
          ) : error ? (
            <div role="alert" className="p-6 text-center">
              <p className="mb-3 text-sm text-destructive">{error}</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setRetry((value) => value + 1)}
              >
                Try again
              </Button>
            </div>
          ) : filtered.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {filtered.map((asset) => (
                <button
                  type="button"
                  key={asset.id}
                  aria-label={`Use ${asset.name}`}
                  aria-pressed={asset.url === currentUrl}
                  onClick={() => {
                    onSelect(asset);
                    onOpenChange(false);
                  }}
                  className="overflow-hidden rounded-lg border bg-card text-left hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-black">
                    {asset.type === "video" ? (
                      <video
                        src={asset.url}
                        muted
                        playsInline
                        preload="metadata"
                        className="size-full object-contain"
                      />
                    ) : (
                      <img
                        src={asset.url}
                        alt=""
                        loading="lazy"
                        className="size-full object-contain"
                      />
                    )}
                    {asset.url === currentUrl && (
                      <Check className="absolute right-2 top-2 size-5 rounded-full bg-primary p-0.5 text-primary-foreground" />
                    )}
                  </div>
                  <span
                    className="block truncate px-2 pt-2 text-xs font-medium"
                    title={asset.name}
                  >
                    {asset.name}
                  </span>
                  <span className="flex items-center gap-1 px-2 pb-2 pt-1 text-[10px] text-muted-foreground">
                    {asset.type === "video" ? (
                      <Film className="size-3" />
                    ) : (
                      <ImageIcon className="size-3" />
                    )}
                    {asset.category}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="p-8 text-center text-sm text-muted-foreground">
              {search
                ? "No matching assets."
                : filterBackgrounds
                  ? "No background videos yet. In Uploaded files, tag your video loops as Background, or upload a new background here."
                  : `No uploaded ${type === "video" ? "videos" : "files"} yet.`}
            </p>
          )}
        </div>
        <div className="flex shrink-0 justify-end border-t pt-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-h-11 md:min-h-8"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

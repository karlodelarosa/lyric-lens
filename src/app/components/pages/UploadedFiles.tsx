import { getSnowCapPlacement } from "../../lib/christmasTheme";
import { useEffect, useMemo, useState } from "react";
import { useOrganization } from "@frontend/contexts/OrganizationContext";
import {
  getUploadedAssets,
  setAssetBackgroundTag,
  type UploadedAsset,
} from "@frontend/lib/api/assets";
import {
  Copy,
  FolderOpen,
  ImageIcon,
  Film,
  RefreshCw,
  Search,
  ExternalLink,
  Check,
} from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { ListPagination } from "../ListPagination";
import { usePagination } from "../../lib/usePagination";
import { toast } from "sonner";

function AssetCard({
  asset,
  organizationId,
  tagsAvailable,
  onTagged,
}: {
  asset: UploadedAsset;
  organizationId: string;
  tagsAvailable: boolean;
  onTagged: (id: string, value: boolean) => void;
}) {
  const [tagging, setTagging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const Icon = asset.type === "video" ? Film : ImageIcon;
  return (
    <article
      data-snow-cap={getSnowCapPlacement()}
      className="christmas-snow-card overflow-hidden rounded-xl border bg-card"
    >
      <div className="flex aspect-video items-center justify-center overflow-hidden border-b bg-muted/50">
        {previewFailed ? (
          <div className="text-center text-muted-foreground">
            <Icon className="mx-auto mb-2 size-8" />
            <p className="text-xs">Preview unavailable</p>
          </div>
        ) : asset.type === "video" ? (
          <video
            src={asset.url}
            controls
            preload="metadata"
            playsInline
            className="h-full w-full object-contain"
            onError={() => setPreviewFailed(true)}
          />
        ) : (
          <img
            src={asset.url}
            alt={asset.name}
            loading="lazy"
            className="h-full w-full object-contain"
            onError={() => setPreviewFailed(true)}
          />
        )}
      </div>
      <div className="space-y-3 p-4">
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-primary">
            <Icon className="size-3.5" />
            {asset.category}
          </p>
          {asset.isBackground && (
            <span className="mb-2 inline-flex rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
              Background
            </span>
          )}
          <h2 className="truncate text-sm font-semibold" title={asset.name}>
            {asset.name}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {asset.size !== null
              ? `${(asset.size / 1024 / 1024).toFixed(2)} MB`
              : ""}
            {asset.createdAt
              ? ` · ${new Date(asset.createdAt).toLocaleDateString()}`
              : ""}
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs">
          <input
            type="checkbox"
            aria-label={`Use ${asset.name} as background`}
            checked={
              asset.isBackground ?? asset.category === "Song backgrounds"
            }
            disabled={tagging || !tagsAvailable}
            onChange={async (event) => {
              const value = event.target.checked;
              setTagging(true);
              try {
                await setAssetBackgroundTag(organizationId, asset.id, value);
                onTagged(asset.id, value);
                toast.success(
                  value ? "Tagged as Background" : "Background tag removed",
                );
              } catch (error) {
                toast.error(
                  error instanceof Error
                    ? error.message
                    : "Could not update background tag",
                );
              } finally {
                setTagging(false);
              }
            }}
            className="accent-primary"
          />
          {tagging ? "Saving tag…" : "Use as background"}
        </label>
        <Input
          aria-label={`URL for ${asset.name}`}
          readOnly
          value={asset.url}
          onFocus={(event) => event.currentTarget.select()}
          className="text-xs"
        />
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(asset.url);
                setCopied(true);
                toast.success("Asset URL copied");
              } catch {
                toast.error("Could not copy. Select and copy the URL above.");
              }
            }}
          >
            {copied ? (
              <Check className="size-4" />
            ) : (
              <Copy className="size-4" />
            )}
            {copied ? "Copied" : "Copy URL"}
          </Button>
          <Button size="sm" variant="ghost" asChild>
            <a
              href={asset.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${asset.name}`}
            >
              <ExternalLink className="size-4" />
            </a>
          </Button>
        </div>
      </div>
    </article>
  );
}

export function UploadedFiles() {
  const { activeOrganizationId, isLoading: organizationLoading } =
    useOrganization();
  const [assets, setAssets] = useState<UploadedAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [usage, setUsage] = useState("all");
  const [tagsAvailable, setTagsAvailable] = useState(true);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setAssets([]);
    setError("");
    if (!activeOrganizationId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void getUploadedAssets(activeOrganizationId)
      .then((result) => {
        if (!cancelled) {
          setAssets(result.assets);
          setTagsAvailable(result.tagsAvailable !== false);
        }
      })
      .catch(() => {
        if (!cancelled)
          setError("Could not load uploaded files. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeOrganizationId, refresh]);
  const filtered = useMemo(
    () =>
      assets.filter(
        (asset) =>
          (type === "all" || asset.type === type) &&
          (usage === "all" || asset.isBackground === true) &&
          `${asset.name} ${asset.category}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
      ),
    [assets, search, type, usage],
  );
  const pagination = usePagination(filtered, [
    search,
    type,
    usage,
    activeOrganizationId,
    refresh,
  ]);
  if (!activeOrganizationId && !organizationLoading)
    return (
      <p className="p-6 text-muted-foreground">
        Select an organization to view its uploaded files.
      </p>
    );
  return (
    <div className="space-y-5 p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold md:text-3xl">
            <FolderOpen className="size-8" />
            Uploaded files
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Tag your loops as Background for quick access in the song editor.
            All files stay in this library.
          </p>
        </div>
        <Button
          variant="outline"
          disabled={loading}
          onClick={() => setRefresh((value) => value + 1)}
        >
          <RefreshCw className="size-4" />
          Refresh
        </Button>
      </header>
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Asset usage filter"
      >
        <Button
          size="sm"
          variant={usage === "all" ? "default" : "outline"}
          aria-pressed={usage === "all"}
          onClick={() => setUsage("all")}
        >
          All uploaded files
        </Button>
        <Button
          size="sm"
          variant={usage === "background" ? "default" : "outline"}
          aria-pressed={usage === "background"}
          onClick={() => setUsage("background")}
        >
          Backgrounds{" "}
          <span className="ml-1 text-xs opacity-70">
            {assets.filter((asset) => asset.isBackground).length}
          </span>
        </Button>
      </div>
      {!tagsAvailable && (
        <p
          role="alert"
          className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs"
        >
          Background tagging requires the latest database migration. Existing
          song backgrounds are still available.
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search files or categories…"
            aria-label="Search uploaded files"
            className="pl-10"
          />
        </div>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger
            aria-label="Filter by file type"
            className="w-full sm:w-44"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All files</SelectItem>
            <SelectItem value="image">Images</SelectItem>
            <SelectItem value="video">Videos</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {loading || organizationLoading ? (
        <p
          role="status"
          className="rounded-xl border p-10 text-center text-muted-foreground"
        >
          Loading uploaded files…
        </p>
      ) : error ? (
        <div role="alert" className="rounded-xl border p-8 text-center">
          <p className="mb-4 text-destructive">{error}</p>
          <Button
            variant="outline"
            onClick={() => setRefresh((value) => value + 1)}
          >
            Try again
          </Button>
        </div>
      ) : filtered.length ? (
        <>
          <p className="text-xs text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? "file" : "files"} ·
            Newest first
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {pagination.paginatedItems.map((asset) => (
              <AssetCard
                key={asset.id}
                asset={asset}
                organizationId={activeOrganizationId!}
                tagsAvailable={tagsAvailable}
                onTagged={(id, value) =>
                  setAssets((previous) =>
                    previous.map((item) =>
                      item.id === id ? { ...item, isBackground: value } : item,
                    ),
                  )
                }
              />
            ))}
          </div>
          <ListPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            rangeStart={pagination.rangeStart}
            rangeEnd={pagination.rangeEnd}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        </>
      ) : (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <FolderOpen className="mx-auto mb-3 size-10 text-primary" />
          <p className="font-semibold">
            {assets.length ? "No matching files" : "No uploaded files yet"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {assets.length
              ? "Try another search or file type."
              : "Files uploaded to songs, setlists, announcements, and service flows will appear here."}
          </p>
        </div>
      )}
    </div>
  );
}

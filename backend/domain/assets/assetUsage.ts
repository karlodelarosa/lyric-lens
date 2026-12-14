type AssetSummary = {
  id: string;
  name: string;
  type: "image" | "video";
  category: string;
  isBackground?: boolean;
};
export function applyAssetUsage<T extends AssetSummary>(
  assets: T[],
  usages: { asset_id: string; is_background: boolean }[],
) {
  const overrides = new Map(
    usages.map((row) => [row.asset_id, row.is_background]),
  );
  return assets.map((asset) => ({
    ...asset,
    isBackground:
      overrides.get(asset.id) ?? asset.category === "Song backgrounds",
  }));
}
export function filterPickerAssets<T extends AssetSummary>(
  assets: T[],
  {
    backgroundsOnly = false,
    type,
    search = "",
  }: { backgroundsOnly?: boolean; type?: "image" | "video"; search?: string },
) {
  const keyword = search.trim().toLowerCase();
  return assets.filter(
    (asset) =>
      (!type || asset.type === type) &&
      (!backgroundsOnly ||
        (asset.isBackground ?? asset.category === "Song backgrounds")) &&
      `${asset.name} ${asset.category}`.toLowerCase().includes(keyword),
  );
}

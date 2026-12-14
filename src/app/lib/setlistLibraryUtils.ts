export type SetlistSort = "newest" | "oldest" | "name";
export function sortSetlistSummaries<
  T extends { name: string; updatedAt?: string | null },
>(setlists: T[], order: SetlistSort): T[] {
  return [...setlists].sort((a, b) => {
    if (order === "name") return a.name.localeCompare(b.name);
    const aTime = a.updatedAt ? Date.parse(a.updatedAt) : NaN;
    const bTime = b.updatedAt ? Date.parse(b.updatedAt) : NaN;
    if (!Number.isFinite(aTime)) return Number.isFinite(bTime) ? 1 : 0;
    if (!Number.isFinite(bTime)) return -1;
    return order === "newest" ? bTime - aTime : aTime - bTime;
  });
}

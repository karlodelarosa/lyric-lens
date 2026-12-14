type FlowSummary = {
  title: string;
  description: string | null;
  updatedAt: string;
};

export function filterAndSortFlows<T extends FlowSummary>(
  flows: T[],
  search: string,
  sort: "updated" | "title",
): T[] {
  const keyword = search.trim().toLowerCase();
  return flows
    .filter((flow) =>
      `${flow.title} ${flow.description ?? ""}`.toLowerCase().includes(keyword),
    )
    .sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title)
        : Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    );
}

export function moveSegment<T>(segments: T[], from: number, to: number): T[] {
  if (from < 0 || to < 0 || from >= segments.length || to >= segments.length)
    return segments;
  const next = [...segments];
  const [segment] = next.splice(from, 1);
  next.splice(to, 0, segment);
  return next;
}

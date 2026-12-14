import type { WorkspaceCue } from "./presentationWorkspace";
export function buildSegmentNavigationItems(cues: WorkspaceCue[]) {
  const items = new Map<
    string,
    {
      id: string;
      label: string;
      cueId: string;
      cueIds: string[];
      songId?: string;
    }
  >();
  for (const cue of cues) {
    const id = cue.songId
      ? `song:${cue.songId}`
      : cue.announcement
        ? `announcement:${cue.announcement.id}`
        : cue.id;
    const existing = items.get(id);
    if (existing) {
      existing.cueIds.push(cue.id);
      continue;
    }
    items.set(id, {
      id,
      label: cue.songTitle ?? cue.announcement?.title ?? cue.label,
      cueId: cue.id,
      cueIds: [cue.id],
      songId: cue.songId,
    });
  }
  return [...items.values()];
}

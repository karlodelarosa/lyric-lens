import { format, isValid, parseISO, startOfDay } from "date-fns";
import { sortSetlistSummaries } from "./setlistLibraryUtils";

type Schedule = { id: string; title: string; date: string; setlistId?: string };
type Setlist = {
  id: string;
  name: string;
  songs: string[];
  updatedAt?: string | null;
};
type Song = {
  id: string;
  title: string;
  artist: string;
  sections: { lyrics: string }[];
};
type Flow = { id: string; title: string; updatedAt: string };
export function getDashboardSummary<S extends Setlist>({
  schedules,
  setlists,
  songs,
  flows,
  now = new Date(),
}: {
  schedules: Schedule[];
  setlists: S[];
  songs: Song[];
  flows: Flow[];
  now?: Date;
}) {
  const upcoming = schedules
    .filter((schedule) => {
      const date = parseISO(schedule.date);
      return isValid(date) && startOfDay(date) >= startOfDay(now);
    })
    .sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime());
  const nextSchedule = upcoming[0];
  const nextSetlist = setlists.find(
    (list) => list.id === nextSchedule?.setlistId,
  );
  const latestSetlist = sortSetlistSummaries(setlists, "newest")[0];
  const attention = [
    ...upcoming
      .filter(
        (schedule) =>
          !setlists.some(
            (list) => list.id === schedule.setlistId && list.songs.length > 0,
          ),
      )
      .slice(0, 3)
      .map((schedule) => ({
        key: `schedule-${schedule.id}`,
        title: schedule.title,
        description: `${format(parseISO(schedule.date), "MMM d")} · needs a setlist`,
        href:
          schedule.setlistId &&
          setlists.some((list) => list.id === schedule.setlistId)
            ? `/setlists?edit=${encodeURIComponent(schedule.setlistId)}`
            : "/schedule",
      })),
    ...songs
      .filter(
        (song) =>
          !song.sections.length ||
          song.sections.every((section) => !section.lyrics.trim()),
      )
      .slice(0, 3)
      .map((song) => ({
        key: `song-${song.id}`,
        title: song.title,
        description: `${song.artist || "Artist not specified"} · no lyrics yet`,
        href: `/songs/${encodeURIComponent(song.id)}/edit`,
      })),
  ].slice(0, 5);
  const recentWork = [
    ...setlists.map((list) => ({
      key: `setlist-${list.id}`,
      title: list.name,
      kind: "Setlist",
      updatedAt: list.updatedAt,
      href: `/setlists?edit=${encodeURIComponent(list.id)}`,
    })),
    ...flows.map((flow) => ({
      key: `flow-${flow.id}`,
      title: flow.title,
      kind: "Service Flow",
      updatedAt: flow.updatedAt,
      href: "/service-flows",
    })),
  ]
    .filter((item): item is typeof item & { updatedAt: string } =>
      Boolean(item.updatedAt && isValid(parseISO(item.updatedAt))),
    )
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 3);
  return { nextSchedule, nextSetlist, latestSetlist, attention, recentWork };
}

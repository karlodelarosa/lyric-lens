import { getSnowCapPlacement } from "../../lib/christmasTheme";
import { useApp } from "../../contexts/AppContext";
import { useOrganization } from "@frontend/contexts/OrganizationContext";
import { getDashboardSummary } from "../../lib/dashboardSummary";
import { buildLiveUrl } from "../../lib/liveStateSync";
import { Link } from "react-router";
import {
  Calendar,
  Music,
  List,
  ArrowRight,
  Plus,
  GitBranch,
  Play,
  AlertTriangle,
  CheckCircle2,
  Pencil,
} from "lucide-react";
import { Button } from "../ui/button";
import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";

const preparationActions = [
  {
    title: "Schedule a service",
    description: "Set the date and details for your next service.",
    href: "/schedule",
    icon: Calendar,
  },
  {
    title: "Build a setlist",
    description: "Choose songs and arrange their order.",
    href: "/setlists?new=1",
    icon: List,
  },
  {
    title: "Arrange a service flow",
    description: "Plan songs, media, and the order of your service.",
    href: "/service-flows",
    icon: GitBranch,
  },
];
export function Dashboard() {
  const {
    schedules,
    setlists,
    songs,
    serviceFlowList,
    songsLoading,
    setlistsLoading,
    schedulesLoading,
    serviceFlowsLoading,
    songsError,
    setlistsError,
    schedulesError,
    serviceFlowsError,
  } = useApp();
  const {
    activeOrganizationId,
    isLoading: organizationLoading,
    loadError: organizationError,
  } = useOrganization();
  const { nextSchedule, nextSetlist, latestSetlist, attention, recentWork } =
    getDashboardSummary({ schedules, setlists, songs, flows: serviceFlowList });
  const loading =
    songsLoading ||
    setlistsLoading ||
    schedulesLoading ||
    serviceFlowsLoading ||
    organizationLoading;
  const errors = [
    ...new Set(
      [
        organizationError,
        songsError,
        setlistsError,
        schedulesError,
        serviceFlowsError,
      ].filter(Boolean),
    ),
  ];
  const latestUpdated =
    latestSetlist?.updatedAt && isValid(parseISO(latestSetlist.updatedAt))
      ? format(parseISO(latestSetlist.updatedAt), "MMM d")
      : null;
  return (
    <div className="space-y-4 p-4 md:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" asChild>
            <Link to="/setlists?new=1">
              <Plus className="size-4" />
              Create setlist
            </Link>
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link to="/songs/new">
              <Plus className="size-4" />
              Add song
            </Link>
          </Button>
        </div>
      </header>
      <section
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card/70 p-4"
        aria-label="Next service"
      >
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border bg-primary/5 text-muted-foreground">
            <Calendar className="size-6" />
          </span>
          <div>
            <h2 className="text-sm font-bold">
              {organizationLoading || schedulesLoading
                ? "Loading your next service…"
                : !activeOrganizationId
                  ? "Select an organization to get started"
                  : nextSchedule
                    ? nextSchedule.title
                    : "No upcoming service scheduled"}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {nextSchedule
                ? `${format(parseISO(nextSchedule.date), "EEEE, MMM d")} · ${nextSetlist?.songs.length ? `${nextSetlist.songs.length} songs ready` : "Needs a setlist"}`
                : "Plan your next service."}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {nextSchedule && nextSetlist?.songs.length ? (
            <Button size="sm" asChild>
              <Link to={buildLiveUrl(nextSetlist.id)}>
                <Play className="size-3.5 fill-current" />
                Use in Live
              </Link>
            </Button>
          ) : null}
          <Button
            size="sm"
            variant={nextSchedule ? "outline" : "default"}
            asChild
          >
            <Link to={!activeOrganizationId ? "/profile" : "/schedule"}>
              {!activeOrganizationId
                ? "Manage workspace"
                : nextSchedule
                  ? "View schedule"
                  : "Schedule service"}
            </Link>
          </Button>
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section
          data-snow-cap={getSnowCapPlacement()}
          className="christmas-snow-card min-w-0 rounded-xl border bg-card/70 p-4"
          aria-label="Latest setlist"
        >
          <h2 className="mb-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Latest setlist
          </h2>
          {setlistsLoading ? (
            <p
              role="status"
              className="py-10 text-center text-sm text-muted-foreground"
            >
              Loading setlists…
            </p>
          ) : latestSetlist ? (
            <>
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-lg font-bold">{latestSetlist.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {latestSetlist.songs.length}{" "}
                    {latestSetlist.songs.length === 1 ? "song" : "songs"}
                    {latestUpdated ? ` · Updated ${latestUpdated}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 px-2.5 text-xs"
                    asChild
                  >
                    <Link
                      to={`/setlists?edit=${encodeURIComponent(latestSetlist.id)}`}
                    >
                      <Pencil className="size-3.5" />
                      Edit setlist
                    </Link>
                  </Button>
                  {latestSetlist.songs.length > 0 && (
                    <Button size="sm" className="h-8 px-2.5 text-xs" asChild>
                      <Link to={buildLiveUrl(latestSetlist.id)}>
                        <Play className="size-3.5 fill-current" />
                        Use in Live
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
              <ol>
                {latestSetlist.songs.map((id, index) => {
                  const song = songs.find((item) => item.id === id);
                  return (
                    <li
                      key={`${id}-${index}`}
                      className="flex items-center gap-3 text-sm"
                    >
                      <span className="w-4 shrink-0 text-xs text-muted-foreground">
                        {index + 1}.
                      </span>
                      {song ? (
                        <Link
                          to={`/songs?preview=${encodeURIComponent(id)}`}
                          className="flex min-w-0 flex-1 items-center justify-between gap-2 border-b py-2 font-medium hover:text-primary"
                        >
                          <span className="truncate">{song.title}</span>
                          <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                        </Link>
                      ) : (
                        <span className="flex-1 border-b py-2 text-xs text-muted-foreground">
                          Unavailable song
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
              {!latestSetlist.songs.length && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Add songs to prepare this setlist for a service.
                </p>
              )}
            </>
          ) : (
            <div className="space-y-3 py-8 text-center">
              <p className="text-sm text-muted-foreground">
                Create your first setlist to start preparing a service.
              </p>
              <Button size="sm" variant="outline" asChild>
                <Link to="/setlists?new=1">
                  <Plus className="size-4" />
                  Create setlist
                </Link>
              </Button>
            </div>
          )}
        </section>
        <section
          data-snow-cap={getSnowCapPlacement()}
          className="christmas-snow-card min-w-0 rounded-xl border bg-card/70 p-4"
        >
          <h2 className="mb-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Prepare for a service
          </h2>
          <div className="space-y-3">
            {preparationActions.map((action) => (
              <Link
                key={action.href}
                to={action.href}
                className="flex items-center gap-3 rounded-xl border bg-card/40 px-3 py-3 transition-colors hover:bg-accent"
              >
                <action.icon className="size-5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">
                    {action.title}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                    {action.description}
                  </span>
                </span>
                <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </section>
      </div>
      {loading ? (
        <p
          role="status"
          className="rounded-xl border px-4 py-3 text-xs text-muted-foreground"
        >
          Checking service readiness…
        </p>
      ) : errors.length ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs"
        >
          <p className="mb-1 flex items-center gap-2 font-semibold">
            <AlertTriangle className="size-4" />
            Some workspace information could not be loaded.
          </p>
          {errors.map((error) => (
            <p key={error}>{error}</p>
          ))}
        </div>
      ) : attention.length ? (
        <section
          aria-label="Needs attention"
          className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4"
        >
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
            Needs attention
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {attention.map((item) => (
              <Link
                key={item.key}
                to={item.href}
                className="flex items-center justify-between gap-2 rounded-lg border bg-card/50 px-3 py-2 hover:bg-accent"
              >
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">
                    {item.description}
                  </span>
                </span>
                <ArrowRight className="size-3.5 shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      ) : activeOrganizationId ? (
        <p
          role="status"
          className="flex items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="size-4 shrink-0" />
          No issues requiring attention.
        </p>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section
          data-snow-cap={getSnowCapPlacement()}
          className="christmas-snow-card min-w-0 rounded-xl border bg-card/70 px-4 py-3"
        >
          <h2 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Recent work
          </h2>
          {recentWork.length ? (
            <div className="divide-y">
              {recentWork.map((item) => (
                <Link
                  key={item.key}
                  to={item.href}
                  className="flex items-center justify-between gap-3 rounded px-1 py-2 hover:bg-accent"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {item.kind} · edited{" "}
                      {formatDistanceToNow(parseISO(item.updatedAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </span>
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Your recent setlists and service flows will appear here.
            </p>
          )}
        </section>
        <section
          data-snow-cap={getSnowCapPlacement()}
          className="christmas-snow-card min-w-0 rounded-xl border bg-card/70 px-4 py-3"
        >
          <h2 className="mb-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Library
          </h2>
          <div className="space-y-2">
            {[
              {
                title: "Songs",
                count: songs.length,
                href: "/songs",
                icon: Music,
              },
              {
                title: "Setlists",
                count: setlists.length,
                href: "/setlists",
                icon: List,
              },
            ].map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="flex items-center gap-3 rounded-xl border bg-card/30 px-3 py-3 text-sm hover:bg-accent"
              >
                <item.icon className="size-4 text-muted-foreground" />
                <span className="flex-1 font-semibold">{item.title}</span>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {item.count}
                </span>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

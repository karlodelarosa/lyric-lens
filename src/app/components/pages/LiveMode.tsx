import {
  readSongCueView,
  SONG_CUE_VIEW_KEY,
  type SongCueView,
} from "../../lib/songCueView";
import {
  LiveWorkspacePanels,
  FittedPreview,
} from "../live/LiveWorkspacePanels";
import { LiveSegmentNavigation } from "../live/LiveSegmentNavigation";
import { SongBackgroundControl } from "../live/SongBackgroundControl";
import {
  getTakenSongBackground,
  readSessionSongBackgrounds,
  type SongBackgroundChoice,
} from "../../lib/liveSongBackground";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useSearchParams } from "react-router";
import { useOrganization } from "@frontend/contexts/OrganizationContext";
import { getServiceFlow } from "@frontend/lib/api/serviceFlows";
import {
  mapServiceFlowDto,
  useApp,
  type ServiceFlow,
  type ServiceFlowSegment,
} from "../../contexts/AppContext";
import { PresentationPreview, CuePreview } from "../live/PresentationPreview";
import { SegmentWorkspace, WorkspaceEmpty } from "../live/SegmentWorkspace";
import {
  buildWorkspaceCues,
  cueToLivePatch,
  findBroadcastCue,
  getAdjacentCue,
  getSongArrowCue,
  getLyricChunks,
  getSegmentView,
  type WorkspaceCue,
  type PresentationState,
} from "../../lib/presentationWorkspace";
import {
  Monitor,
  Type,
  Palette,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Image as ImageIcon,
  Play,
  Maximize2,
  Rows3,
  Video,
  Eraser,
  EyeOff,
  Timer,
  TimerReset,
  Smartphone,
  Copy,
  GitBranch,
  ListMusic,
  Music,
  Settings2,
  ArrowLeft,
  ArrowRight,
  Megaphone,
  BookOpen,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "../ui/sheet";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Slider } from "../ui/slider";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Switch } from "../ui/switch";
import { cn } from "../../lib/utils";
import {
  broadcastPresenterMessage,
  openPresenterWindow,
  requestPresenterFullscreen,
} from "../../lib/presenterWindow";
import { toast } from "sonner";
import { useOnlineStatus } from "../../lib/useOnlineStatus";
import {
  formatCountdown,
  getContrastingTextColor,
} from "../../lib/liveDisplayUtils";
import {
  generateRemotePin,
  joinRemoteChannel,
  REMOTE_COMMAND_EVENT,
  REMOTE_STATUS_EVENT,
  type RemoteCommandPayload,
  type RemoteStatusPayload,
} from "../../lib/remoteControl";
import type { RealtimeChannel } from "@supabase/supabase-js";

type CueSource = { flowId: string | null; segments: ServiceFlowSegment[] };
const segmentIcons = {
  music: Music,
  song: Music,
  announcements: Megaphone,
  welcome: Sparkles,
  cue: MessageSquare,
  countdown: Timer,
  scripture: BookOpen,
};
const segmentLabels = {
  music: "Setlist",
  song: "Song",
  announcements: "Announcements",
  welcome: "Welcome",
  cue: "Custom",
  countdown: "Countdown",
  scripture: "Scripture",
};
function standaloneSource(
  setlist: { id: string; name: string } | undefined,
): CueSource {
  return {
    flowId: null,
    segments: setlist
      ? [
          {
            id: `setlist:${setlist.id}`,
            label: setlist.name,
            kind: "music",
            position: 0,
            notes: null,
            setlistId: setlist.id,
            setlistName: setlist.name,
            songId: null,
            songTitle: null,
            songArtist: null,
            welcomeMedia: null,
            countdownSeconds: null,
            announcements: [],
          },
        ]
      : [],
  };
}
const contentKeys = [
  "slideMode",
  "currentServiceFlowId",
  "currentSegmentId",
  "currentSongId",
  "currentSectionId",
  "currentSetlistId",
  "currentChunkIndex",
  "currentAnnouncementId",
  "currentAnnouncementTitle",
  "currentAnnouncementBody",
  "currentAnnouncementSlides",
  "currentCueLabel",
  "currentCueNotes",
  "welcomeSlideUrl",
  "welcomeSlideType",
  "displayLyrics",
  "countdown",
] as const;

const fontOptions = [
  "Inter",
  "Montserrat",
  "Georgia",
  "Arial",
  "Helvetica",
  "Times New Roman",
  "Courier New",
  "Verdana",
];

const fontWeightOptions = [
  { label: "Regular (400)", value: "400" },
  { label: "Medium (500)", value: "500" },
  { label: "SemiBold (600)", value: "600" },
  { label: "Bold (700)", value: "700" },
  { label: "ExtraBold (800)", value: "800" },
  { label: "Black (900)", value: "900" },
];

const backgroundPresets = [
  {
    name: "Purple Gradient",
    type: "gradient",
    value: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    textColor: "#ffffff",
  },
  {
    name: "Blue Gradient",
    type: "gradient",
    value: "linear-gradient(135deg, #0093E9 0%, #80D0C7 100%)",
    textColor: "#ffffff",
  },
  {
    name: "Sunset",
    type: "gradient",
    value: "linear-gradient(135deg, #FA8BFF 0%, #2BD2FF 50%, #2BFF88 100%)",
    textColor: "#ffffff",
  },
  {
    name: "Ocean",
    type: "gradient",
    value: "linear-gradient(135deg, #4158D0 0%, #C850C0 46%, #FFCC70 100%)",
    textColor: "#ffffff",
  },
  { name: "White", type: "color", value: "#ffffff", textColor: "#000000" },
  { name: "Dark", type: "color", value: "#1a1a1a", textColor: "#ffffff" },
  { name: "Black", type: "color", value: "#000000", textColor: "#ffffff" },
];

export function LiveMode() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { activeOrganizationId } = useOrganization();
  const {
    songs,
    setlists,
    offlineSetlistIds,
    liveState,
    updateLiveState,
    updateSongBackgroundDefault,
    clearScreen,
    serviceFlowList,
    serviceFlowsLoading,
  } = useApp();
  const isOnline = useOnlineStatus();
  const [songView, setSongView] = useState<SongCueView>(() =>
    readSongCueView(typeof window !== "undefined" ? window.localStorage : null),
  );
  useEffect(() => {
    try {
      window.localStorage.setItem(SONG_CUE_VIEW_KEY, songView);
    } catch {
      /* View switching still works when preference storage is unavailable. */
    }
  }, [songView]);
  const [songBackgrounds, setSongBackgrounds] = useState<
    Record<string, SongBackgroundChoice>
  >(() =>
    readSessionSongBackgrounds(
      typeof window !== "undefined" ? window.sessionStorage : null,
      activeOrganizationId,
    ),
  );
  const backgroundSessionOrg = useRef(activeOrganizationId);
  useEffect(() => {
    if (backgroundSessionOrg.current !== activeOrganizationId) {
      backgroundSessionOrg.current = activeOrganizationId;
      setSongBackgrounds(
        readSessionSongBackgrounds(window.sessionStorage, activeOrganizationId),
      );
      return;
    }
    if (activeOrganizationId)
      try {
        window.sessionStorage.setItem(
          `live-song-backgrounds:${activeOrganizationId}`,
          JSON.stringify(songBackgrounds),
        );
      } catch {
        /* Session choices still work when browser storage is unavailable. */
      }
  }, [activeOrganizationId, songBackgrounds]);
  const backgroundForCue = (cue: WorkspaceCue | null) => {
    const song =
      cue?.kind === "lyrics"
        ? songs.find((song) => song.id === cue.songId)
        : undefined;
    return song && cue
      ? getTakenSongBackground(
          song,
          cue.sectionId,
          songBackgrounds[song.id] ?? { mode: "default" },
        )
      : null;
  };
  const [liveSourceMode, setLiveSourceMode] = useState<"flow" | "setlist">(
    () =>
      searchParams.get("setlistId") && !searchParams.get("serviceFlowId")
        ? "setlist"
        : "flow",
  );
  const serviceFlowId =
    searchParams.get("serviceFlowId") || liveState.currentServiceFlowId;
  const [activeServiceFlow, setActiveServiceFlow] =
    useState<ServiceFlow | null>(null);
  const [isLoadingServiceFlow, setIsLoadingServiceFlow] = useState(false);
  const [flowError, setFlowError] = useState("");
  const [flowRetry, setFlowRetry] = useState(0);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(
    null,
  );
  const [selectedCueBySegment, setSelectedCueBySegment] = useState<
    Record<string, string>
  >({});
  const [selectedSetlistId, setSelectedSetlistId] = useState<string | null>(
    () => searchParams.get("setlistId") || liveState.currentSetlistId || null,
  );
  const [broadcastSource, setBroadcastSource] = useState<CueSource | null>(
    null,
  );
  const [queued, setQueued] = useState<{
    cue: WorkspaceCue;
    source: CueSource;
  } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualLyricsInput, setManualLyricsInput] = useState("");
  const manualReturnRef = useRef<Partial<PresentationState> | null>(null);
  const [customColorInput, setCustomColorInput] = useState(
    liveState.background.type === "color"
      ? liveState.background.value
      : "#000000",
  );
  const [videoUrlInput, setVideoUrlInput] = useState(
    liveState.backgroundVideoUrl ?? "",
  );
  const [quickCountdownValue, setQuickCountdownValue] = useState("5");
  const [quickCountdownUnit, setQuickCountdownUnit] = useState<
    "seconds" | "minutes"
  >("minutes");
  const [countdownDisplaySeconds, setCountdownDisplaySeconds] = useState<
    number | null
  >(null);
  const [remotePin, setRemotePin] = useState<string | null>(null);
  const remoteChannelRef = useRef<RealtimeChannel | null>(null);
  const presenterWindowRef = useRef<Window | null>(null);
  const latestStateRef = useRef(liveState);
  latestStateRef.current = liveState;

  // Loading or browsing a flow never writes to the synchronized output state.
  useEffect(() => {
    let cancelled = false;
    setActiveServiceFlow(null);
    setSelectedSegmentId(null);
    setFlowError("");
    if (!serviceFlowId || !activeOrganizationId) {
      setIsLoadingServiceFlow(false);
      return;
    }
    setIsLoadingServiceFlow(true);
    void getServiceFlow(activeOrganizationId, serviceFlowId)
      .then(({ serviceFlow }) => {
        if (cancelled) return;
        const flow = mapServiceFlowDto(serviceFlow);
        setActiveServiceFlow(flow);
        setSelectedSegmentId(
          flow.segments.some(
            (segment) => segment.id === latestStateRef.current.currentSegmentId,
          )
            ? latestStateRef.current.currentSegmentId
            : (flow.segments[0]?.id ?? null),
        );
      })
      .catch(() => {
        if (!cancelled) setFlowError("Could not load the service flow.");
      })
      .finally(() => {
        if (!cancelled) setIsLoadingServiceFlow(false);
      });
    return () => {
      cancelled = true;
    };
  }, [serviceFlowId, activeOrganizationId, flowRetry]);

  // Keep the broadcasting flow's sequence even when the operator views another flow.
  useEffect(() => {
    const flowId = liveState.currentServiceFlowId;
    if (!activeOrganizationId) return;
    if (!flowId) {
      setBroadcastSource(
        standaloneSource(
          setlists.find((list) => list.id === liveState.currentSetlistId),
        ),
      );
      return;
    }
    if (broadcastSource?.flowId === flowId) return;
    let cancelled = false;
    void getServiceFlow(activeOrganizationId, flowId)
      .then(({ serviceFlow }) => {
        if (!cancelled) {
          const flow = mapServiceFlowDto(serviceFlow);
          setBroadcastSource({ flowId: flow.id, segments: flow.segments });
        }
      })
      .catch(() => {
        /* Existing output remains intact if the source was removed. */
      });
    return () => {
      cancelled = true;
    };
  }, [
    liveState.currentServiceFlowId,
    liveState.currentSetlistId,
    activeOrganizationId,
    setlists,
    broadcastSource?.flowId,
  ]);

  useEffect(() => {
    setQueued(null);
    setSelectedCueBySegment({});
    setBroadcastSource(null);
  }, [activeOrganizationId]);
  useEffect(() => {
    const id = searchParams.get("setlistId");
    if (id) setSelectedSetlistId(id);
  }, [searchParams]);
  const selectedSetlist =
    setlists.find((list) => list.id === selectedSetlistId) ??
    (liveSourceMode === "setlist" ? setlists[0] : undefined);
  const viewedSource = useMemo<CueSource>(
    () =>
      liveSourceMode === "flow"
        ? {
            flowId: activeServiceFlow?.id ?? null,
            segments: activeServiceFlow?.segments ?? [],
          }
        : standaloneSource(selectedSetlist),
    [liveSourceMode, activeServiceFlow, selectedSetlist],
  );
  const selectedSegment =
    viewedSource.segments.find((segment) => segment.id === selectedSegmentId) ??
    viewedSource.segments[0];
  const buildCues = useCallback(
    (source: CueSource) =>
      buildWorkspaceCues({
        ...source,
        songs,
        setlists,
        useLineChunks: liveState.useLineChunks,
        linesPerSlide: liveState.linesPerSlide,
      }),
    [songs, setlists, liveState.useLineChunks, liveState.linesPerSlide],
  );
  const viewedCues = useMemo(
    () => buildCues(viewedSource),
    [buildCues, viewedSource],
  );
  const workspaceCues = viewedCues.filter(
    (cue) => cue.segmentId === selectedSegment?.id,
  );
  const broadcastingCues = useMemo(
    () => (broadcastSource ? buildCues(broadcastSource) : []),
    [buildCues, broadcastSource],
  );
  const broadcastCue = findBroadcastCue(broadcastingCues, liveState);
  const segmentKey = `${viewedSource.flowId ?? "standalone"}:${selectedSegment?.id ?? "none"}`;
  const selectedCue =
    workspaceCues.find((cue) => cue.id === selectedCueBySegment[segmentKey]) ??
    (selectedSegment?.kind === "music" || selectedSegment?.kind === "song"
      ? workspaceCues.find((cue) => cue.kind === "lyrics")
      : undefined) ??
    workspaceCues[0] ??
    null;
  const selectedIndex = workspaceCues.findIndex(
    (cue) => cue.id === selectedCue?.id,
  );
  // Re-resolve queued IDs after content/chunk changes; never silently queue a different cue.
  const queuedCue = queued
    ? (buildCues(queued.source).find((cue) => cue.id === queued.cue.id) ?? null)
    : null;
  const sequenceCue =
    broadcastCue ??
    (manualReturnRef.current
      ? findBroadcastCue(broadcastingCues, manualReturnRef.current)
      : null);
  const nextCue =
    queuedCue ?? getAdjacentCue(broadcastingCues, sequenceCue?.id ?? null, 1);
  const selectCue = (cue: WorkspaceCue) =>
    setSelectedCueBySegment((previous) => ({
      ...previous,
      [segmentKey]: cue.id,
    }));
  const navigationCues = selectedCue?.songId
    ? workspaceCues.filter((cue) => cue.songId === selectedCue.songId)
    : workspaceCues;
  const navigationIndex = navigationCues.findIndex(
    (cue) => cue.id === selectedCue?.id,
  );
  const browseCue = (direction: 1 | -1) => {
    const cue = navigationCues[navigationIndex + direction];
    if (cue) selectCue(cue);
  };
  const takeCue = (
    cue: WorkspaceCue,
    source: CueSource = viewedSource,
    startCountdown = false,
  ) => {
    const patch = {
      ...cueToLivePatch(cue),
      songBackgroundOverride: backgroundForCue(cue),
    };
    if (startCountdown && patch.countdown)
      patch.countdown = {
        ...patch.countdown,
        status: "running",
        endAt: Date.now() + patch.countdown.durationSeconds * 1000,
      };
    manualReturnRef.current = null;
    setBroadcastSource(source);
    if (queued?.cue.id === cue.id) setQueued(null);
    updateLiveState(patch);
  };
  const takeNext = () => {
    if (nextCue)
      takeCue(
        nextCue,
        queuedCue && queued ? queued.source : (broadcastSource ?? viewedSource),
      );
  };
  const takeBroadcastPrevious = () => {
    const previous = getAdjacentCue(
      broadcastingCues,
      sequenceCue?.id ?? null,
      -1,
    );
    if (previous && broadcastSource) takeCue(previous, broadcastSource);
  };
  const handleSelectServiceFlow = (id: string) => {
    const params = new URLSearchParams(searchParams);
    params.set("serviceFlowId", id);
    params.delete("setlistId");
    setLiveSourceMode("flow");
    setSearchParams(params, { replace: true });
  };
  const handleClearScreen = () =>
    liveState.clearText ? updateLiveState({ clearText: false }) : clearScreen();
  const applyCustomColor = () =>
    updateLiveState({
      background: { type: "color", value: customColorInput },
      textColor: getContrastingTextColor(customColorInput),
    });
  useEffect(() => {
    setVideoUrlInput(liveState.backgroundVideoUrl ?? "");
  }, [liveState.backgroundVideoUrl]);
  useEffect(() => {
    if (liveState.background.type === "color")
      setCustomColorInput(liveState.background.value);
  }, [liveState.background]);

  const previewCountdownRemainingSeconds =
    liveState.countdown?.status === "running"
      ? (countdownDisplaySeconds ?? liveState.countdown.remainingSeconds)
      : (liveState.countdown?.remainingSeconds ?? null);
  const handleTogglePauseCountdown = () => {
    const countdown = liveState.countdown;
    if (!countdown) return;
    if (countdown.status === "running")
      updateLiveState({
        countdown: {
          ...countdown,
          status: "paused",
          endAt: null,
          remainingSeconds: countdown.endAt
            ? Math.max(0, Math.ceil((countdown.endAt - Date.now()) / 1000))
            : countdown.remainingSeconds,
        },
      });
    if (countdown.status === "paused")
      updateLiveState({
        countdown: {
          ...countdown,
          status: "running",
          endAt: Date.now() + countdown.remainingSeconds * 1000,
        },
      });
  };
  const handleRestartCountdown = () => {
    const countdown = liveState.countdown;
    if (countdown)
      updateLiveState({
        countdown: {
          ...countdown,
          status: "running",
          remainingSeconds: countdown.durationSeconds,
          endAt: Date.now() + countdown.durationSeconds * 1000,
        },
      });
  };
  const handleStartQuickCountdown = () => {
    const raw = Number(quickCountdownValue);
    if (!Number.isFinite(raw) || raw <= 0) {
      toast.error("Enter a countdown duration above 0");
      return;
    }
    const durationSeconds = Math.max(
      1,
      Math.round(raw * (quickCountdownUnit === "minutes" ? 60 : 1)),
    );
    const patch = cueToLivePatch({
      id: "quick-countdown",
      flowId: null,
      segmentId: "quick-countdown",
      segmentLabel: "Quick countdown",
      kind: "countdown",
      label: "Quick countdown",
      text: "",
      chunkIndex: 0,
      countdownSeconds: durationSeconds,
    });
    updateLiveState({
      ...patch,
      currentSegmentId: null,
      countdown: {
        status: "running",
        durationSeconds,
        endAt: Date.now() + durationSeconds * 1000,
        remainingSeconds: durationSeconds,
        label: null,
        autoAdvance: false,
      },
    });
  };
  const takeNextRef = useRef(takeNext);
  takeNextRef.current = takeNext;
  useEffect(() => {
    const countdown = liveState.countdown;
    if (
      liveState.slideMode !== "countdown" ||
      countdown?.status !== "running" ||
      !countdown.endAt
    ) {
      setCountdownDisplaySeconds(null);
      return;
    }
    let finished = false;
    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil((countdown.endAt! - Date.now()) / 1000),
      );
      setCountdownDisplaySeconds(remaining);
      if (!remaining && !finished) {
        finished = true;
        updateLiveState({
          countdown: {
            ...countdown,
            status: "done",
            endAt: null,
            remainingSeconds: 0,
          },
        });
        if (countdown.autoAdvance) takeNextRef.current();
      }
    };
    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [
    liveState.slideMode,
    liveState.countdown?.status,
    liveState.countdown?.endAt,
    updateLiveState,
  ]);

  // Only broadcasting content drives the live lyrics synchronization, never local selections.
  useEffect(() => {
    if (liveState.slideMode !== "lyrics") return;
    const song = songs.find((item) => item.id === liveState.currentSongId);
    const section = song?.sections.find(
      (item) => item.id === liveState.currentSectionId,
    );
    const chunks = section
      ? getLyricChunks(section.lyrics, liveState.linesPerSlide)
      : [];
    const safeIndex = Math.min(
      Math.max(0, liveState.currentChunkIndex),
      Math.max(0, chunks.length - 1),
    );
    const text =
      liveState.manualLyrics ??
      (section
        ? liveState.useLineChunks
          ? chunks[safeIndex]
          : section.lyrics
        : liveState.displayLyrics);
    const needsClamp =
      liveState.manualLyrics == null &&
      liveState.useLineChunks &&
      section &&
      safeIndex !== liveState.currentChunkIndex;
    if (needsClamp || liveState.displayLyrics !== text)
      updateLiveState({
        displayLyrics: text ?? null,
        ...(needsClamp ? { currentChunkIndex: safeIndex } : {}),
      });
  }, [
    songs,
    liveState.slideMode,
    liveState.currentSongId,
    liveState.currentSectionId,
    liveState.currentChunkIndex,
    liveState.manualLyrics,
    liveState.useLineChunks,
    liveState.linesPerSlide,
    liveState.displayLyrics,
    updateLiveState,
  ]);

  const handlePushManualLyrics = () => {
    const text = manualLyricsInput.trim();
    if (!text) {
      toast.error("Enter lyrics to push live");
      return;
    }
    if (!manualReturnRef.current) {
      manualReturnRef.current = Object.fromEntries(
        contentKeys.map((key) => [key, liveState[key]]),
      );
      if (
        liveState.countdown?.status === "running" &&
        liveState.countdown.endAt
      )
        manualReturnRef.current.countdown = {
          ...liveState.countdown,
          remainingSeconds: Math.max(
            0,
            Math.ceil((liveState.countdown.endAt - Date.now()) / 1000),
          ),
        };
    }
    updateLiveState({
      slideMode: "lyrics",
      manualLyrics: text,
      displayLyrics: text,
      countdown: null,
      clearText: false,
    });
  };
  const handleRestoreManual = () => {
    const previous = manualReturnRef.current;
    if (previous) {
      const countdown = previous.countdown;
      updateLiveState({
        ...previous,
        manualLyrics: null,
        countdown:
          countdown?.status === "running"
            ? {
                ...countdown,
                endAt: Date.now() + countdown.remainingSeconds * 1000,
              }
            : countdown,
      });
      manualReturnRef.current = null;
    } else updateLiveState({ manualLyrics: null });
  };
  const openOrFocusPresenter = () => {
    const existing = presenterWindowRef.current;
    if (existing && !existing.closed) {
      existing.focus();
      return existing;
    }
    const opened = openPresenterWindow("/presenter");
    presenterWindowRef.current = opened;
    return opened;
  };
  const handleOpenOutputWindow = () => {
    const presenter = openOrFocusPresenter();
    if (!presenter) {
      toast.error(
        "Allow pop-ups for this site, then click Open output window again.",
      );
      return;
    }
    updateLiveState({ isLive: true });
  };
  const handleGoLive = () => {
    const presenter = openOrFocusPresenter();
    if (!presenter) {
      toast.error("Allow pop-ups for this site, then click Go Live again.");
      return;
    }
    updateLiveState({ isLive: true });
    requestPresenterFullscreen(presenter);
    broadcastPresenterMessage({ type: "REQUEST_FULLSCREEN" });
  };
  const handleFillScreenOutput = () => {
    const presenter = openOrFocusPresenter();
    if (!presenter) {
      toast.error("Allow pop-ups to open the output window.");
      return;
    }
    requestPresenterFullscreen(presenter);
    broadcastPresenterMessage({ type: "REQUEST_FULLSCREEN" });
  };

  const handleArrowCue = (direction: 1 | -1) => {
    if (selectedSegment?.kind !== "music" && selectedSegment?.kind !== "song") {
      browseCue(direction);
      return;
    }
    const anchor =
      selectedCue?.kind === "lyrics"
        ? selectedCue.id
        : (broadcastCue?.id ?? null);
    const cue = getSongArrowCue(workspaceCues, anchor, direction);
    if (cue) {
      selectCue(cue);
      takeCue(cue);
    }
  };

  const actionsRef = useRef({
    handleArrowCue,
    takeNext,
    takeBroadcastPrevious,
    takeSelected: () => {
      if (selectedCue) takeCue(selectedCue);
    },
    clear: handleClearScreen,
  });
  actionsRef.current = {
    handleArrowCue,
    takeNext,
    takeBroadcastPrevious,
    takeSelected: () => {
      if (selectedCue) takeCue(selectedCue);
    },
    clear: handleClearScreen,
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        settingsOpen ||
        manualOpen
      )
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.closest(
          'input, textarea, select, a, [contenteditable="true"], [role="combobox"], [role="dialog"], [role="menu"], [role="listbox"], [role="separator"], [data-live-view-toggle], button[aria-expanded]',
        ) ||
          (target.closest("button") &&
            !target.closest(
              '[data-workspace-cue], [data-song-navigation], nav[aria-label="Segments"]',
            )))
      )
        return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        actionsRef.current.handleArrowCue(event.key === "ArrowRight" ? 1 : -1);
      }
      if (event.key === " ") {
        event.preventDefault();
        actionsRef.current.takeSelected();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [settingsOpen, manualOpen]);
  const handleEnableRemote = () => {
    try {
      const pin = generateRemotePin();
      const channel = joinRemoteChannel(pin);
      channel
        .on(
          "broadcast",
          { event: REMOTE_COMMAND_EVENT },
          ({ payload }: { payload: RemoteCommandPayload }) => {
            if (payload.command === "next") actionsRef.current.takeNext();
            else if (payload.command === "previous")
              actionsRef.current.takeBroadcastPrevious();
            else if (payload.command === "clear") actionsRef.current.clear();
          },
        )
        .subscribe((status) => {
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
            toast.error(
              "Remote control connection failed — check your network.",
            );
        });
      remoteChannelRef.current = channel;
      setRemotePin(pin);
    } catch {
      toast.error("Remote control isn't available right now");
    }
  };
  const handleDisableRemote = () => {
    const channel = remoteChannelRef.current;
    if (channel) {
      void channel.send({
        type: "broadcast",
        event: REMOTE_STATUS_EVENT,
        payload: {
          active: false,
          title: null,
          subtitle: null,
        } satisfies RemoteStatusPayload,
      });
      void channel.unsubscribe();
    }
    remoteChannelRef.current = null;
    setRemotePin(null);
  };
  useEffect(
    () => () => {
      void remoteChannelRef.current?.unsubscribe();
    },
    [],
  );
  useEffect(() => {
    if (!remotePin || !remoteChannelRef.current) return;
    const payload: RemoteStatusPayload = {
      active: true,
      title:
        liveState.manualLyrics != null
          ? "Manual override"
          : (broadcastCue?.songTitle ??
            broadcastCue?.label ??
            liveState.currentAnnouncementTitle ??
            liveState.currentCueLabel ??
            (liveState.slideMode === "countdown"
              ? "Countdown"
              : "Live output")),
      subtitle:
        liveState.slideMode === "countdown"
          ? formatCountdown(previewCountdownRemainingSeconds ?? 0)
          : (broadcastCue?.segmentLabel ?? liveState.slideMode),
    };
    void remoteChannelRef.current.send({
      type: "broadcast",
      event: REMOTE_STATUS_EVENT,
      payload,
    });
  }, [
    remotePin,
    broadcastCue?.id,
    liveState.slideMode,
    liveState.manualLyrics,
    liveState.currentAnnouncementTitle,
    liveState.currentCueLabel,
    previewCountdownRemainingSeconds,
  ]);
  const SegmentIcon = selectedSegment
    ? segmentIcons[getSegmentView(selectedSegment)]
    : GitBranch;

  return (
    <div className="live-workspace flex h-full min-h-0 flex-col bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-2">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleGoLive}
            className="flex items-center gap-2 font-bold"
            title="Open live output"
          >
            <span
              className={cn(
                "size-2.5 rounded-full",
                liveState.isLive ? "bg-red-500" : "bg-muted-foreground",
              )}
            />
            {liveState.isLive ? "LIVE" : "Go Live"}
          </button>
          <span className="hidden border-l pl-4 text-sm font-medium xl:block">
            {activeServiceFlow?.title ||
              selectedSetlist?.name ||
              "Presentation workspace"}
          </span>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant={liveSourceMode === "flow" ? "default" : "outline"}
              onClick={() => setLiveSourceMode("flow")}
            >
              <GitBranch className="size-4" />
              Service Flow
            </Button>
            <Button
              size="sm"
              variant={liveSourceMode === "setlist" ? "default" : "outline"}
              onClick={() => setLiveSourceMode("setlist")}
            >
              <ListMusic className="size-4" />
              Setlist
            </Button>
          </div>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <Button
            size="sm"
            variant={liveState.blackout ? "destructive" : "outline"}
            onClick={() => updateLiveState({ blackout: !liveState.blackout })}
            aria-pressed={liveState.blackout}
          >
            <EyeOff className="size-4" />
            {liveState.blackout ? "End blackout" : "Blackout"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleClearScreen}
            aria-pressed={liveState.clearText}
          >
            <Eraser className="size-4" />
            {liveState.clearText ? "Show text" : "Clear text"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings2 className="size-4" />
            Output settings
          </Button>
          <Button
            size="sm"
            onClick={handleOpenOutputWindow}
            title="Open or focus the separate presentation window"
            className="output-window-button ml-1 h-8 shrink-0 gap-2 px-3 text-xs font-semibold"
          >
            <Monitor className="size-5" />
            Open output window
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </header>
      <LiveWorkspacePanels
        navigation={
          <aside
            aria-label="Service flow navigation"
            className="h-full min-h-0 min-w-0 space-y-3 overflow-y-auto p-3"
          >
            <h2 className="text-xs font-bold uppercase">
              {liveSourceMode === "flow" ? "Service flow" : "Setlist"}
            </h2>
            {liveSourceMode === "flow" ? (
              <Select
                value={activeServiceFlow?.id || ""}
                onValueChange={handleSelectServiceFlow}
              >
                <SelectTrigger
                  className="h-8 text-xs"
                  aria-label="Select service flow"
                >
                  <SelectValue
                    placeholder={
                      isLoadingServiceFlow || serviceFlowsLoading
                        ? "Loading service flows…"
                        : "Select a service flow"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {serviceFlowList.map((flow) => (
                    <SelectItem key={flow.id} value={flow.id}>
                      {flow.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Select
                value={selectedSetlist?.id || ""}
                onValueChange={(id) => {
                  setSelectedSetlistId(id);
                  setSelectedSegmentId(null);
                }}
              >
                <SelectTrigger
                  className="h-8 text-xs"
                  aria-label="Select setlist"
                >
                  <SelectValue placeholder="Select a setlist" />
                </SelectTrigger>
                <SelectContent>
                  {setlists.map((list) => (
                    <SelectItem key={list.id} value={list.id}>
                      {list.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {isLoadingServiceFlow && liveSourceMode === "flow" && (
              <p role="status" className="text-sm text-muted-foreground">
                Loading segments…
              </p>
            )}
            {flowError && liveSourceMode === "flow" && (
              <div role="alert" className="space-y-2">
                <p className="text-sm text-destructive">{flowError}</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setFlowRetry((value) => value + 1)}
                >
                  Try again
                </Button>
              </div>
            )}
            <LiveSegmentNavigation
              key={viewedSource.flowId ?? selectedSetlistId ?? "standalone"}
              segments={viewedSource.segments}
              cues={viewedCues}
              selectedSegmentId={selectedSegment?.id}
              selectedCue={selectedCue}
              liveCue={broadcastCue}
              queuedCue={queuedCue}
              icons={segmentIcons}
              labels={segmentLabels}
              onSelectSegment={setSelectedSegmentId}
              onSelectCue={(segmentId, cue) => {
                setSelectedSegmentId(segmentId);
                setSelectedCueBySegment((previous) => ({
                  ...previous,
                  [`${viewedSource.flowId ?? "standalone"}:${segmentId}`]:
                    cue.id,
                }));
              }}
            />
          </aside>
        }
        workspace={
          <main
            aria-label="Segment workspace"
            className="h-full min-h-0 min-w-0 overflow-y-auto p-3 md:p-4"
          >
            {selectedSegment ? (
              <>
                {selectedSegment.kind !== "music" &&
                  selectedSegment.kind !== "song" && (
                    <div className="mb-4 flex items-start gap-3">
                      <SegmentIcon className="mt-1 size-7 shrink-0 text-muted-foreground" />
                      <div>
                        <h1 className="text-xl font-bold">
                          {selectedSegment.label}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {workspaceCues.length}{" "}
                          {workspaceCues.length === 1 ? "cue" : "cues"}
                          {getSegmentView(selectedSegment) === "announcements"
                            ? ` · ${selectedSegment.announcements.length} ${selectedSegment.announcements.length === 1 ? "item" : "items"}`
                            : ""}
                        </p>
                      </div>
                    </div>
                  )}
                {!isOnline &&
                  selectedSegment.setlistId &&
                  !offlineSetlistIds.includes(selectedSegment.setlistId) && (
                    <p className="mb-4 text-xs text-destructive">
                      Download this setlist to use it offline.
                    </p>
                  )}
                <SegmentWorkspace
                  key={segmentKey}
                  segment={selectedSegment}
                  cues={workspaceCues}
                  selectedCueId={selectedCue?.id ?? null}
                  liveCueId={broadcastCue?.id ?? null}
                  nextCueId={nextCue?.id ?? null}
                  queuedCueId={queuedCue?.id ?? null}
                  songView={songView}
                  onSongViewChange={setSongView}
                  renderSongSlide={(cue) => (
                    <CuePreview
                      cue={cue}
                      state={liveState}
                      songs={songs}
                      backgroundOverride={backgroundForCue(cue)}
                      staticThumbnail
                    />
                  )}
                  songBackgroundControl={(songId) => {
                    const song = songs.find((item) => item.id === songId);
                    const cue =
                      workspaceCues.find(
                        (item) =>
                          item.id === selectedCue?.id && item.songId === songId,
                      ) ??
                      workspaceCues.find(
                        (item) =>
                          item.kind === "lyrics" && item.songId === songId,
                      );
                    return song && cue ? (
                      <SongBackgroundControl
                        key={songId}
                        song={song}
                        cue={cue}
                        songs={songs}
                        state={liveState}
                        organizationId={activeOrganizationId}
                        choice={songBackgrounds[songId] ?? { mode: "default" }}
                        onSaveDefault={async (url) => {
                          if (
                            liveState.currentSongId === songId &&
                            !liveState.songBackgroundOverride
                          ) {
                            updateLiveState({
                              songBackgroundOverride: getTakenSongBackground(
                                song,
                                liveState.currentSectionId ?? undefined,
                                { mode: "default" },
                              ),
                            });
                          }
                          await updateSongBackgroundDefault(songId, url);
                        }}
                        onApply={(choice) => {
                          setSongBackgrounds((previous) => ({
                            ...previous,
                            [songId]: choice,
                          }));
                          setQueued({ cue, source: viewedSource });
                        }}
                      />
                    ) : null;
                  }}
                  onSelect={selectCue}
                  onTake={(cue) => takeCue(cue)}
                  countdown={liveState.countdown}
                  countdownRemaining={previewCountdownRemainingSeconds}
                  onStartCountdown={(cue) => takeCue(cue, viewedSource, true)}
                  onPauseCountdown={handleTogglePauseCountdown}
                  onRestartCountdown={handleRestartCountdown}
                />
              </>
            ) : (
              <WorkspaceEmpty>
                {isLoadingServiceFlow
                  ? "Loading your workspace…"
                  : "Select a service flow and segment to begin. Your live output stays unchanged while browsing."}
              </WorkspaceEmpty>
            )}
          </main>
        }
        previews={
          <aside
            aria-label="Output previews"
            className="flex h-full min-h-0 min-w-0 flex-col gap-2 overflow-y-auto p-3"
          >
            <section className="flex min-h-0 flex-1 flex-col gap-2 pt-2">
              <h2 className="flex h-6 shrink-0 items-center gap-2 text-sm font-bold sm:h-8">
                <span className="size-2.5 rounded-full bg-red-500" />
                Live output
              </h2>
              <FittedPreview>
                <PresentationPreview
                  state={liveState}
                  songs={songs}
                  countdownRemaining={previewCountdownRemainingSeconds}
                />
              </FittedPreview>
              <p className="hidden h-8 shrink-0 items-center truncate text-[10px] text-muted-foreground sm:flex">
                {liveState.blackout
                  ? "Blackout active"
                  : liveState.clearText
                    ? "Text cleared"
                    : liveState.manualLyrics != null
                      ? "Manual override active"
                      : broadcastCue
                        ? `${broadcastCue.segmentLabel} · ${broadcastCue.songTitle ?? broadcastCue.label}`
                        : "Current broadcast"}
              </p>
            </section>
            <section className="flex min-h-0 flex-1 flex-col gap-2 border-t pt-2">
              <div className="flex h-6 shrink-0 items-center justify-between gap-2 sm:h-8">
                <h2 className="flex items-center gap-2 text-sm font-bold">
                  <Play className="size-4 text-primary" />
                  Next cue
                </h2>
                {queuedCue && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setQueued(null)}
                  >
                    Reset queue
                  </Button>
                )}
              </div>
              <FittedPreview>
                <CuePreview
                  cue={nextCue}
                  state={liveState}
                  songs={songs}
                  backgroundOverride={backgroundForCue(nextCue)}
                />
              </FittedPreview>
              <div className="hidden h-8 shrink-0 items-center justify-between gap-2 sm:flex">
                <p className="min-w-0 truncate text-[10px] text-muted-foreground">
                  {nextCue
                    ? `${queuedCue ? "Queued" : "Upcoming"}: ${nextCue.segmentLabel} · ${nextCue.label}`
                    : "End of service order"}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!nextCue}
                  onClick={takeNext}
                >
                  Take next
                </Button>
              </div>
            </section>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t pt-2">
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <span
                  className={cn(
                    "size-2 rounded-full",
                    liveState.isLive ? "bg-green-500" : "bg-muted-foreground",
                  )}
                />
                {liveState.isLive ? "Output active" : "Output not started"}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setManualOpen(true)}
                >
                  Manual override
                </Button>
              </div>
            </div>
          </aside>
        }
      />
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t bg-card px-4 py-2">
        <p className="min-w-0 truncate text-xs">
          <span className="font-bold">
            {selectedSegment?.label || "Ready to present"}
          </span>
          <span className="mx-2 text-border">|</span>
          <span className="text-muted-foreground">
            {selectedCue
              ? `${selectedCue.songTitle ?? selectedCue.label} · Cue ${navigationIndex + 1} of ${navigationCues.length}`
              : "No cue selected"}
          </span>
        </p>
        <div className="grid w-full grid-cols-4 gap-1 sm:flex sm:w-auto sm:gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 min-w-0 gap-1 px-2 text-[11px] sm:text-xs"
            disabled={navigationIndex <= 0}
            onClick={() => browseCue(-1)}
          >
            <ArrowLeft className="hidden size-3.5 sm:block" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 min-w-0 gap-1 px-2 text-[11px] sm:text-xs"
            disabled={
              navigationIndex < 0 ||
              navigationIndex >= navigationCues.length - 1
            }
            onClick={() => browseCue(1)}
          >
            Next Cue
            <ArrowRight className="hidden size-3.5 sm:block" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 min-w-0 gap-1 px-2 text-[11px] sm:text-xs"
            disabled={!selectedCue}
            onClick={() => {
              if (selectedCue)
                setQueued({ cue: selectedCue, source: viewedSource });
            }}
          >
            Queue Next
          </Button>
          <Button
            size="sm"
            className="h-8 min-w-0 gap-1 px-2 text-[11px] sm:text-xs"
            disabled={!selectedCue}
            onClick={() => {
              if (selectedCue) takeCue(selectedCue);
            }}
          >
            <Play className="hidden size-3.5 sm:block" />
            Take Live
          </Button>
        </div>
      </footer>
      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
        <SheetContent className="overflow-y-auto p-6">
          <SheetHeader>
            <SheetTitle>Output settings</SheetTitle>
            <SheetDescription>
              Adjust the display, background and presenter tools.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-6">
            {/* Font Settings */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Type className="w-4 h-4" />
                <Label>Typography</Label>
              </div>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label className="text-xs">Font Family</Label>
                  <Select
                    value={liveState.fontFamily}
                    onValueChange={(value) =>
                      updateLiveState({ fontFamily: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {fontOptions.map((font) => (
                        <SelectItem key={font} value={font}>
                          {font}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">
                    Font Size: {liveState.fontSize}px
                  </Label>
                  <Slider
                    value={[liveState.fontSize]}
                    onValueChange={([value]) =>
                      updateLiveState({ fontSize: value })
                    }
                    min={24}
                    max={150}
                    step={2}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">
                    Line Height: {liveState.lineHeight}
                  </Label>
                  <Slider
                    value={[liveState.lineHeight]}
                    onValueChange={([value]) =>
                      updateLiveState({ lineHeight: value })
                    }
                    min={1}
                    max={2.5}
                    step={0.1}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">Text Transform</Label>
                  <Select
                    value={liveState.textTransform}
                    onValueChange={(value: any) =>
                      updateLiveState({ textTransform: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Normal</SelectItem>
                      <SelectItem value="uppercase">UPPERCASE</SelectItem>
                      <SelectItem value="lowercase">lowercase</SelectItem>
                      <SelectItem value="capitalize">Capitalize</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  variant={
                    liveState.textTransform === "uppercase"
                      ? "default"
                      : "outline"
                  }
                  onClick={() =>
                    updateLiveState({
                      textTransform:
                        liveState.textTransform === "uppercase"
                          ? "none"
                          : "uppercase",
                    })
                  }
                >
                  Toggle ALL CAPS
                </Button>

                <div className="space-y-2">
                  <Label className="text-xs">Font Weight</Label>
                  <Select
                    value={String(liveState.fontWeight)}
                    onValueChange={(value) =>
                      updateLiveState({
                        fontWeight: Number(value) as
                          | 400
                          | 500
                          | 600
                          | 700
                          | 800
                          | 900,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {fontWeightOptions.map((weight) => (
                        <SelectItem key={weight.value} value={weight.value}>
                          {weight.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Alignment */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <AlignCenter className="w-4 h-4" />
                <Label>Alignment</Label>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={
                    liveState.alignment === "left" ? "default" : "outline"
                  }
                  size="icon"
                  onClick={() => updateLiveState({ alignment: "left" })}
                >
                  <AlignLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant={
                    liveState.alignment === "center" ? "default" : "outline"
                  }
                  size="icon"
                  onClick={() => updateLiveState({ alignment: "center" })}
                >
                  <AlignCenter className="w-4 h-4" />
                </Button>
                <Button
                  variant={
                    liveState.alignment === "right" ? "default" : "outline"
                  }
                  size="icon"
                  onClick={() => updateLiveState({ alignment: "right" })}
                >
                  <AlignRight className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Vertical Position</Label>
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    variant={
                      liveState.verticalPosition === "top"
                        ? "default"
                        : "outline"
                    }
                    onClick={() => updateLiveState({ verticalPosition: "top" })}
                  >
                    Top
                  </Button>
                  <Button
                    variant={
                      liveState.verticalPosition === "center"
                        ? "default"
                        : "outline"
                    }
                    onClick={() =>
                      updateLiveState({ verticalPosition: "center" })
                    }
                  >
                    Center
                  </Button>
                  <Button
                    variant={
                      liveState.verticalPosition === "bottom"
                        ? "default"
                        : "outline"
                    }
                    onClick={() =>
                      updateLiveState({ verticalPosition: "bottom" })
                    }
                  >
                    Bottom
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">
                  Top Padding: {liveState.topPadding}px
                </Label>
                <Slider
                  value={[liveState.topPadding]}
                  onValueChange={([value]) =>
                    updateLiveState({ topPadding: value })
                  }
                  min={0}
                  max={200}
                  step={4}
                  disabled={liveState.verticalPosition !== "top"}
                />
                <p className="text-xs text-muted-foreground">
                  Adds extra spacing from the top edge when vertical position is
                  Top.
                </p>
              </div>
            </div>

            <div className="rounded-lg border-2 border-primary/40 bg-primary/5 p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Rows3 className="w-4 h-4 text-primary" />
                  <Label className="text-base font-semibold text-primary">
                    Slide Options
                  </Label>
                </div>
                <Badge variant="secondary">Important</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Configure how lyrics are split and previewed before going live.
              </p>
              <div className="flex items-center justify-between rounded-md border bg-background/80 p-3">
                <div className="space-y-0.5">
                  <Label className="text-sm">Narrow BG to Lyrics Only</Label>
                  <p className="text-xs text-muted-foreground">
                    Show lyrics background in a top band; keep the rest black.
                  </p>
                </div>
                <Switch
                  checked={liveState.narrowLyricsBackground}
                  onCheckedChange={(checked) =>
                    updateLiveState({ narrowLyricsBackground: checked })
                  }
                  aria-label="Narrow background to lyrics only"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">
                  Background Height:{" "}
                  {liveState.narrowLyricsBackgroundHeight ?? 30}%
                </Label>
                <Slider
                  value={[liveState.narrowLyricsBackgroundHeight ?? 30]}
                  onValueChange={([value]) =>
                    updateLiveState({ narrowLyricsBackgroundHeight: value })
                  }
                  min={10}
                  max={100}
                  step={1}
                  disabled={!liveState.narrowLyricsBackground}
                  aria-label="Lyrics background height"
                />
              </div>
              <div className="flex items-center justify-between rounded-md border bg-background/80 p-3">
                <div className="space-y-0.5">
                  <Label className="text-sm">Line chunks</Label>
                  <p className="text-xs text-muted-foreground">
                    Split each section into smaller slides.
                  </p>
                </div>
                <Switch
                  checked={liveState.useLineChunks}
                  onCheckedChange={(checked) =>
                    updateLiveState({
                      useLineChunks: checked,
                      currentChunkIndex: 0,
                    })
                  }
                  aria-label="Toggle line chunks"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">
                  Lines per chunk: {liveState.linesPerSlide}
                </Label>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((value) => (
                    <Button
                      key={value}
                      type="button"
                      size="sm"
                      variant={
                        liveState.linesPerSlide === value
                          ? "default"
                          : "outline"
                      }
                      onClick={() =>
                        updateLiveState({
                          linesPerSlide: value,
                          currentChunkIndex: 0,
                        })
                      }
                    >
                      {value}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Choose between 1 and 4 lines per chunk.
                </p>
              </div>
            </div>

            {/* Background */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Label>Background</Label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {backgroundPresets.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() =>
                      updateLiveState({
                        background: {
                          type: preset.type as "color" | "gradient",
                          value: preset.value,
                        },
                        textColor: preset.textColor,
                      })
                    }
                    className={cn(
                      "h-16 rounded-lg border-2 transition-all",
                      liveState.background.value === preset.value
                        ? "border-primary ring-2 ring-primary/50"
                        : "border-border hover:border-primary/50",
                      preset.value === "#ffffff" && "border-border",
                    )}
                    style={{ background: preset.value }}
                    title={preset.name}
                  >
                    <span className="sr-only">{preset.name}</span>
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Custom Color</Label>
                <Input
                  type="color"
                  value={customColorInput}
                  onChange={(e) => setCustomColorInput(e.target.value)}
                  onMouseUp={applyCustomColor}
                  onTouchEnd={applyCustomColor}
                  onBlur={applyCustomColor}
                  className="h-10"
                />
                <p className="text-xs text-muted-foreground">
                  Color applies when you release the picker to avoid preview
                  flicker.
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div>
                  <Label className="font-medium">Force solid background</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Override any song or section video with the solid
                    color/gradient above, for this service.
                  </p>
                </div>
                <Switch
                  checked={liveState.forceSolidBackground}
                  onCheckedChange={(checked) =>
                    updateLiveState({ forceSolidBackground: checked })
                  }
                />
              </div>

              <div
                className={cn(
                  "space-y-2",
                  liveState.forceSolidBackground && "opacity-50",
                )}
              >
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4" />
                  <Label className="text-xs">
                    Fallback Background Video URL
                  </Label>
                </div>
                <Input
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
                  placeholder="https://your-cdn.com/background.mp4"
                  disabled={liveState.forceSolidBackground}
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={liveState.forceSolidBackground}
                    onClick={() =>
                      updateLiveState({
                        backgroundVideoUrl: videoUrlInput.trim() || null,
                      })
                    }
                  >
                    Apply video background
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={liveState.forceSolidBackground}
                    onClick={() => {
                      setVideoUrlInput("");
                      updateLiveState({ backgroundVideoUrl: null });
                    }}
                  >
                    Clear
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Songs with a background video configured in the Song Library
                  use that automatically, brightening for chorus/bridge and
                  dimming for verses. This URL is only used as a fallback for
                  songs without one, or for welcome/announcement/blank screens.
                  {liveState.forceSolidBackground &&
                    " Disabled while solid background is forced."}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                <Label>Remote Control</Label>
              </div>
              {remotePin ? (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Open this on a phone to send Next / Previous / Clear:
                  </p>
                  <div className="flex items-center justify-center gap-2 rounded-lg border bg-background/80 py-3">
                    <span className="text-2xl font-bold tracking-[0.3em] tabular-nums">
                      {remotePin}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        const link = `${window.location.origin}/remote/${remotePin}`;
                        void navigator.clipboard
                          .writeText(link)
                          .then(() => toast.success("Link copied"))
                          .catch(() => toast.error("Failed to copy link"));
                      }}
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy link
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleDisableRemote}
                    >
                      Disable
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    This code stops working once you disable it or leave this
                    page.
                  </p>
                </div>
              ) : (
                <Button
                  className="w-full"
                  variant="outline"
                  onClick={handleEnableRemote}
                >
                  <Smartphone className="w-4 h-4 mr-2" />
                  Enable remote control
                </Button>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <TimerReset className="w-4 h-4" />
                <Label>Quick Countdown</Label>
              </div>
              <p className="text-xs text-muted-foreground">
                Start a countdown right now — for a spontaneous break, service
                start, or anything not planned into a service flow.
              </p>
              <div className="flex gap-2">
                <Input
                  type="number"
                  min={1}
                  value={quickCountdownValue}
                  onChange={(e) => setQuickCountdownValue(e.target.value)}
                  className="w-20"
                />
                <Select
                  value={quickCountdownUnit}
                  onValueChange={(value: "seconds" | "minutes") =>
                    setQuickCountdownUnit(value)
                  }
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="seconds">Seconds</SelectItem>
                    <SelectItem value="minutes">Minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={handleStartQuickCountdown}>
                <Play className="w-4 h-4 mr-2" />
                Flash countdown live
              </Button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4" />
                <Label>Idle screen clear</Label>
              </div>
              <p className="text-xs text-muted-foreground">
                Automatically hide lyrics after no presenter activity. Welcome
                slides are not cleared by idle timeout.
              </p>
              <Select
                value={String(liveState.idleTimeoutSeconds)}
                onValueChange={(value) =>
                  updateLiveState({ idleTimeoutSeconds: Number(value) })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Off</SelectItem>
                  <SelectItem value="60">1 minute</SelectItem>
                  <SelectItem value="120">2 minutes</SelectItem>
                  <SelectItem value="300">5 minutes</SelectItem>
                  <SelectItem value="600">10 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </SheetContent>
      </Sheet>
      <Sheet open={manualOpen} onOpenChange={setManualOpen}>
        <SheetContent className="p-6">
          <SheetHeader>
            <SheetTitle>Manual override</SheetTitle>
            <SheetDescription>
              Push custom lyrics to the live output.
            </SheetDescription>
          </SheetHeader>
          <Textarea
            aria-label="Manual lyrics"
            value={manualLyricsInput}
            onChange={(event) => setManualLyricsInput(event.target.value)}
            placeholder="Type or paste lyrics…"
            className="min-h-40"
          />
          <Button onClick={handlePushManualLyrics}>
            Push manual lyrics live
          </Button>
          <Button variant="outline" onClick={handleRestoreManual}>
            Restore previous content
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  );
}

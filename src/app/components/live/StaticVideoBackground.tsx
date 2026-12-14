import { useEffect, useRef, useState } from "react";
import { Film } from "lucide-react";
import { getVideoPoster } from "../../lib/videoPoster";
import { getVideoBackgroundVisualStyle } from "../../lib/sectionIntensity";

export function StaticVideoBackground({
  videoUrl,
  intensity,
}: {
  videoUrl: string | null;
  intensity: number;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [result, setResult] = useState<{
    url: string;
    poster: string | null;
  } | null>(null);
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || !videoUrl) return;
    let cancelled = false;
    void getVideoPoster(videoUrl).then((poster) => {
      if (!cancelled) setResult({ url: videoUrl, poster });
    });
    return () => {
      cancelled = true;
    };
  }, [visible, videoUrl]);
  const poster = result?.url === videoUrl ? result.poster : null;
  const { filter, scrimOpacity, glowOpacity } =
    getVideoBackgroundVisualStyle(intensity);
  return (
    <div
      ref={frame}
      className="absolute inset-0"
      data-static-video-background="true"
    >
      {poster && (
        <>
          <img
            src={poster}
            alt=""
            className="absolute inset-0 size-full object-cover"
            style={{ filter }}
          />
          <div
            className="pointer-events-none absolute inset-0 bg-black"
            style={{ opacity: scrimOpacity }}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: glowOpacity,
              background:
                "radial-gradient(ellipse at center, rgba(255,208,140,0.9) 0%, rgba(255,208,140,0) 70%)",
              mixBlendMode: "screen",
            }}
          />
        </>
      )}
      {videoUrl && !poster && result?.url === videoUrl && (
        <Film
          className="absolute bottom-6 right-6 size-10 text-white/40"
          aria-label="Video still unavailable"
        />
      )}
    </div>
  );
}

/** One still per source, shared by the cue grid. Capture jobs run serially. */
export function createVideoPosterCache(
  capture: (url: string) => Promise<string | null>,
  limit = 40,
) {
  const cache = new Map<string, Promise<string | null>>();
  let queue = Promise.resolve();
  return (url: string) => {
    const existing = cache.get(url);
    if (existing) return existing;
    const job = queue.then(() => capture(url)).catch(() => null);
    queue = job.then(() => undefined);
    cache.set(url, job);
    if (cache.size > limit) cache.delete(cache.keys().next().value!);
    return job;
  };
}
function captureVideoPoster(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    let settled = false;
    const finish = (poster: string | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onloadeddata = null;
      video.onseeked = null;
      video.onerror = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
      resolve(poster);
    };
    const timer = setTimeout(() => finish(null), 8000);
    const capture = () => {
      if (video.readyState < 2 || !video.videoWidth) return;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = Math.round(
          (640 * video.videoHeight) / video.videoWidth,
        );
        const context = canvas.getContext("2d");
        if (!context) {
          finish(null);
          return;
        }
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(canvas.toDataURL("image/jpeg", 0.8));
      } catch {
        finish(null);
      }
    };
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onloadedmetadata = () => {
      video.currentTime = Math.min(
        0.1,
        Number.isFinite(video.duration) ? Math.max(0, video.duration / 2) : 0.1,
      );
    };
    video.onseeked = capture;
    video.onloadeddata = () => {
      if (!video.seeking) capture();
    };
    video.onerror = () => finish(null);
    video.src = url;
    video.load();
  });
}
export const getVideoPoster = createVideoPosterCache(captureVideoPoster);

import { useEffect, useState, type CSSProperties } from "react";
import { useTheme } from "../contexts/ThemeContext";
import { CHRISTMAS_EXPIRES_AT, isChristmasActive } from "../lib/christmasTheme";

export function useChristmasTheme() {
  const [active, setActive] = useState(isChristmasActive);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timeout);
      const enabled = isChristmasActive();
      setActive(enabled);
      setHidden(document.hidden);
      if (enabled) {
        // A single expiry wake-up; cap long delays at the browser timer limit.
        timeout = setTimeout(
          refresh,
          Math.min(CHRISTMAS_EXPIRES_AT - Date.now(), 2_147_483_647),
        );
      }
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);

  return { active, hidden };
}

export function ChristmasSnow() {
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const flakes = new Map<HTMLElement, Animation>();
    const removeFlake = (flake: HTMLElement) => {
      flakes.get(flake)?.cancel();
      flakes.delete(flake);
      flake.remove();
    };
    const spawnSnow = (event: MouseEvent) => {
      if (
        reducedMotion.matches ||
        document.hidden ||
        event.detail === 0 ||
        !(event.target instanceof Element) ||
        !event.target.closest(
          '.app-shell[data-christmas="true"][data-seasonal-motion="on"]',
        )
      ) {
        return;
      }

      for (let i = 0; i < 8; i++) {
        // Keep rapid clicks from accumulating a large particle layer.
        if (flakes.size >= 64) removeFlake(flakes.keys().next().value!);
        const flake = document.createElement("span");
        flake.className = "christmas-click-flake";
        flake.setAttribute("aria-hidden", "true");
        const size = 3 + Math.random() * 4;
        Object.assign(flake.style, {
          left: `${event.clientX + (Math.random() - 0.5) * 20}px`,
          top: `${event.clientY - Math.random() * 8}px`,
          width: `${size}px`,
          height: `${size}px`,
        });
        document.body.appendChild(flake);
        const drift = (Math.random() - 0.5) * 70;
        const fall = 65 + Math.random() * 65;
        const animation = flake.animate(
          [
            { transform: "translate3d(0, 0, 0)", opacity: 0 },
            {
              transform: `translate3d(${drift * 0.2}px, ${fall * 0.12}px, 0)`,
              opacity: 0.95,
              offset: 0.18,
            },
            {
              transform: `translate3d(${drift * 0.7}px, ${fall * 0.6}px, 0)`,
              opacity: 0.6,
              offset: 0.65,
            },
            { transform: `translate3d(${drift}px, ${fall}px, 0)`, opacity: 0 },
          ],
          { duration: 900 + Math.random() * 650, easing: "linear" },
        );
        flakes.set(flake, animation);
        animation.onfinish = () => removeFlake(flake);
      }
    };
    document.addEventListener("click", spawnSnow);
    return () => {
      document.removeEventListener("click", spawnSnow);
      for (const flake of flakes.keys()) removeFlake(flake);
    };
  }, []);

  return (
    <div className="christmas-snow" aria-hidden="true">
      {Array.from({ length: 20 }, (_, i) => (
        <span
          key={i}
          style={
            {
              left: `${(i * 37 + 3) % 100}%`,
              "--snow-size": `${i % 4 === 0 ? 5 : 3}px`,
              "--snow-duration": `${14 + (i % 7) * 2}s`,
              "--snow-delay": `${-i * 2.7}s`,
              "--snow-drift": `${(i % 2 ? 1 : -1) * (18 + i)}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function ChristmasSky() {
  return (
    <div className="christmas-sky">
      <svg
        className="christmas-sky-clouds"
        viewBox="0 0 240 80"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <g fill="currentColor">
          <path
            d="M12 58a12 12 0 0 1 11-17 20 20 0 0 1 38-4 14 14 0 0 1 22 16 10 10 0 0 1-6 18H22a12 12 0 0 1-10-13Z"
            opacity=".25"
          />
          <path
            d="M135 36a9 9 0 0 1 12-10 15 15 0 0 1 29-2 11 11 0 0 1 17 11 8 8 0 0 1-5 14h-43a10 10 0 0 1-10-13Z"
            opacity=".16"
          />
          <path d="m105 12 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" opacity=".8" />
          <circle cx="39" cy="14" r="1.5" />
          <circle cx="216" cy="58" r="1.5" />
          <circle cx="87" cy="67" r="1" />
        </g>
      </svg>
      <svg
        className="christmas-sky-center"
        viewBox="0 0 240 100"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <g fill="currentColor">
          <path
            d="M74 60a12 12 0 0 1 16-14 23 23 0 0 1 44-4 16 16 0 0 1 25 17 12 12 0 0 1-9 21H88a15 15 0 0 1-14-20Z"
            fill="var(--christmas-snow)"
            opacity=".25"
          />
          <path
            d="M155 36a8 8 0 0 1 10-10 14 14 0 0 1 27-3 10 10 0 0 1 16 10 8 8 0 0 1-6 14h-37a9 9 0 0 1-10-11Z"
            fill="var(--christmas-snow)"
            opacity=".16"
          />
          <path d="m116 8 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" opacity=".8" />
          <path
            d="m41 39 2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM195 24l1.5 4.5L201 30l-4.5 1.5L195 36l-1.5-4.5L189 30l4.5-1.5Z"
            opacity=".65"
          />
          <circle cx="72" cy="23" r="1.5" />
          <circle cx="171" cy="68" r="1.5" />
          <circle cx="213" cy="79" r="1" />
        </g>
      </svg>
      <div className="christmas-sky-right">
        <svg
          className="christmas-sky-small-cloud"
          viewBox="0 0 100 70"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M12 41a10 10 0 0 1 13-10 17 17 0 0 1 32-3 12 12 0 0 1 19 13 9 9 0 0 1-7 16H24a12 12 0 0 1-12-16Z"
            opacity=".2"
          />
          <path
            d="m78 6 1.5 4.5L84 12l-4.5 1.5L78 18l-1.5-4.5L72 12l4.5-1.5Z"
            opacity=".8"
          />
        </svg>
        <ChristmasMoon />
      </div>
    </div>
  );
}

export function ChristmasMoon() {
  const [bright, setBright] = useState(false);
  const { theme } = useTheme();
  const isDay = theme === "light";
  const celestialBody = isDay ? "sun" : "moon";

  return (
    <button
      type="button"
      className="christmas-moon"
      data-celestial={celestialBody}
      aria-label={isDay ? "Sun glow" : "Moon glow"}
      aria-pressed={bright}
      title={`${bright ? "Dim" : "Brighten"} the ${celestialBody}`}
      onClick={() => setBright((value) => !value)}
    >
      <svg
        key={`${celestialBody}-${bright}`}
        className="christmas-moon-scene"
        viewBox="0 0 120 90"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <g className="christmas-moon-crescent">
          {isDay ? (
            <>
              <circle cx="76" cy="43" r="18" fill="currentColor" />
              <g stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                <path d="M76 12v6M76 68v6M45 43h6M101 43h6M54 21l4 4M94 61l4 4M54 65l4-4M94 25l4-4" />
              </g>
              <path
                d="M64 39a13 13 0 0 1 12-9"
                stroke="#fff9df"
                strokeWidth="2"
                strokeLinecap="round"
                opacity=".6"
              />
            </>
          ) : (
            <>
              <path
                d="M79 13a29 29 0 1 0 24 43A27 27 0 0 1 79 13Z"
                fill="currentColor"
              />
              <path
                d="M58 40a21 21 0 0 0 16 27"
                stroke="#fff9df"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity=".5"
              />
            </>
          )}
        </g>
        <g className="christmas-moon-stars" fill="currentColor">
          <path d="m25 12 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />
          <path d="m104 17 1.5 4.5L110 23l-4.5 1.5L104 29l-1.5-4.5L98 23l4.5-1.5Z" />
          <path d="m30 61 1.5 4.5L36 67l-4.5 1.5L30 73l-1.5-4.5L24 67l4.5-1.5Z" />
          <circle cx="44" cy="35" r="1.5" />
          <circle cx="94" cy="77" r="1.5" />
          <circle cx="13" cy="45" r="1" />
        </g>
      </svg>
    </button>
  );
}

export function ChristmasStocking() {
  return (
    <svg
      className="christmas-stocking"
      viewBox="0 0 40 52"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M27 4v9"
        stroke="var(--christmas-cranberry)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="m14 17 19-3 3 23c1 7-18 14-23 10-6-4-3-10 3-13l1-1Z"
        fill="var(--christmas-cranberry)"
      />
      <path
        d="m12 13 22-3 2 11-22 3Z"
        fill="var(--christmas-snow)"
        stroke="#dbe2ed"
      />
      <path
        d="m28 27 2 10-10 6"
        stroke="white"
        strokeOpacity=".35"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

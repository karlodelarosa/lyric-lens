import { useEffect, useState, type CSSProperties } from "react";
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

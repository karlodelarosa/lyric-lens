import { useEffect, type RefObject } from "react";
/** Keep the mobile app shell inside the visual viewport when the keyboard opens. */
export function useMobileViewport(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const viewport = window.visualViewport;
    // Portalled pickers and drawers need the same keyboard-aware dimensions.
    const documentRoot = document.documentElement;
    let frame = 0;
    let revealFrame = 0;
    let previousHeight = viewport?.height ?? window.innerHeight;
    const measure = () => {
      const element = root.current;
      if (!element) return;
      const height = viewport?.height ?? window.innerHeight;
      element.style.setProperty("--app-viewport-height", `${height}px`);
      documentRoot.style.setProperty("--app-viewport-height", `${height}px`);
      documentRoot.style.setProperty(
        "--app-viewport-top",
        `${viewport?.offsetTop ?? 0}px`,
      );
      element.style.setProperty(
        "--app-viewport-top",
        `${viewport?.offsetTop ?? 0}px`,
      );
      if (
        window.matchMedia("(max-width:767px)").matches &&
        previousHeight - height > 40
      ) {
        const active = document.activeElement;
        if (
          active instanceof HTMLElement &&
          element.contains(active) &&
          active.matches("input,textarea")
        )
          revealFrame = requestAnimationFrame(() =>
            active.scrollIntoView({ block: "nearest", inline: "nearest" }),
          );
      }
      previousHeight = height;
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(revealFrame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    viewport?.addEventListener("resize", schedule);
    viewport?.addEventListener("scroll", schedule);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(revealFrame);
      documentRoot.style.removeProperty("--app-viewport-height");
      documentRoot.style.removeProperty("--app-viewport-top");
      viewport?.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [root]);
}

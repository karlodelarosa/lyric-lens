import { useEffect } from "react";
import { createScrollbarActivity } from "./scrollbarActivity";

export function useAutoHideScrollbars() {
  useEffect(() => {
    const activity = createScrollbarActivity();
    const onScroll = (event: Event) => {
      const target =
        event.target === document ? document.scrollingElement : event.target;
      if (target instanceof HTMLElement) activity.show(target);
    };
    // Reveal hidden native thumbs when approaching their hit area, including
    // horizontal and RTL scrollbars. Wheel, touch and keyboard scrolling all
    // use the same captured scroll event above.
    const edgePanel = (event: PointerEvent) => {
      let panel = event.target instanceof Element ? event.target : null;
      while (panel instanceof HTMLElement) {
        const vertical = panel.scrollHeight > panel.clientHeight;
        const horizontal = panel.scrollWidth > panel.clientWidth;
        if (vertical || horizontal) {
          const style = getComputedStyle(panel);
          const root = panel === document.scrollingElement;
          const canY =
            vertical && (root || /auto|scroll/.test(style.overflowY));
          const canX =
            horizontal && (root || /auto|scroll/.test(style.overflowX));
          const rect = root
            ? { left: 0, right: innerWidth, bottom: innerHeight }
            : panel.getBoundingClientRect();
          const side =
            style.direction === "rtl"
              ? Math.abs(event.clientX - rect.left)
              : Math.abs(event.clientX - rect.right);
          if (
            (canY && side <= 14) ||
            (canX && Math.abs(event.clientY - rect.bottom) <= 14)
          )
            return panel;
        }
        panel = panel.parentElement;
      }
      return null;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const panel = edgePanel(event);
      if (panel) activity.show(panel);
    };
    const onPointerDown = (event: PointerEvent) => {
      const panel = edgePanel(event);
      if (panel) activity.hold(panel);
    };
    const release = () => activity.release();
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    return () => {
      document.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
      activity.dispose();
    };
  }, []);
}

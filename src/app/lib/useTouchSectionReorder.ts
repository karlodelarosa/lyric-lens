import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { getTouchReorderIndex } from "./touchSectionReorder";

/** Touch gestures belong only to the handle; the rest of the form scrolls normally. */
export function useTouchSectionReorder(
  row: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  onMove: (from: number, to: number) => void,
  onStart?: () => void,
) {
  const [dragging, setDragging] = useState(false);
  const callbacks = useRef({ onMove, onStart });
  callbacks.current = { onMove, onStart };
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);
  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (
      !enabled ||
      !["touch", "pen"].includes(event.pointerType) ||
      !row.current
    )
      return;
    event.preventDefault();
    cleanup.current?.();
    const list = row.current.closest("[data-section-list]");
    if (!list) return;
    const pointerId = event.pointerId;
    let y = event.clientY;
    let frame = 0;
    let scroller: HTMLElement | null = row.current.parentElement;
    while (
      scroller &&
      !/auto|scroll/.test(getComputedStyle(scroller).overflowY)
    )
      scroller = scroller.parentElement;
    const reorder = () => {
      const rows = Array.from(
        list.querySelectorAll<HTMLElement>("[data-song-section-row]"),
      );
      const from = rows.findIndex((element) => element === row.current);
      if (from < 0) return;
      const target = getTouchReorderIndex(
        y,
        rows.map((element) => element.getBoundingClientRect()),
        from,
      );
      if (target !== from) callbacks.current.onMove(from, target);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      event.preventDefault();
      y = event.clientY;
      reorder();
    };
    const detach = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("blur", stop);
      cleanup.current = null;
    };
    const stop = () => {
      detach();
      setDragging(false);
    };
    const end = (event: PointerEvent) => {
      if (event.pointerId === pointerId) stop();
    };
    const tick = () => {
      if (scroller) {
        const bounds = scroller.getBoundingClientRect();
        const delta =
          y < bounds.top + 40 ? -10 : y > bounds.bottom - 40 ? 10 : 0;
        if (delta) {
          scroller.scrollBy({ top: delta });
          reorder();
        }
      }
      frame = requestAnimationFrame(tick);
    };
    callbacks.current.onStart?.();
    setDragging(true);
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("blur", stop);
    cleanup.current = detach;
    frame = requestAnimationFrame(tick);
  };
  return { dragging, onPointerDown };
}

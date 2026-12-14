const ACTIVE_ATTRIBUTE = "data-scrollbar-active";
const IDLE_DELAY = 1200;

/** Tracks each scroll panel independently without causing React renders. */
export function createScrollbarActivity() {
  const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
  let held: HTMLElement | null = null;
  const show = (element: HTMLElement) => {
    clearTimeout(timers.get(element));
    element.setAttribute(ACTIVE_ATTRIBUTE, "");
    timers.set(
      element,
      setTimeout(() => {
        if (held === element) return;
        element.removeAttribute(ACTIVE_ATTRIBUTE);
        timers.delete(element);
      }, IDLE_DELAY),
    );
  };
  return {
    show,
    hold(element: HTMLElement) {
      held = element;
      show(element);
    },
    release() {
      const element = held;
      held = null;
      if (element) show(element);
    },
    dispose() {
      for (const [element, timer] of timers) {
        clearTimeout(timer);
        element.removeAttribute(ACTIVE_ATTRIBUTE);
      }
      timers.clear();
      held = null;
    },
  };
}

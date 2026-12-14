import { afterEach, describe, expect, it, vi } from "vitest";
import { createScrollbarActivity } from "../src/app/lib/scrollbarActivity";
function element() {
  const attributes = new Set<string>();
  return {
    setAttribute: (name: string) => attributes.add(name),
    removeAttribute: (name: string) => attributes.delete(name),
    hasAttribute: (name: string) => attributes.has(name),
  } as unknown as HTMLElement;
}
afterEach(() => vi.useRealTimers());
describe("scrollbar activity", () => {
  it("reveals only the active panel and hides it after activity stops", () => {
    vi.useFakeTimers();
    const activity = createScrollbarActivity();
    const first = element();
    const second = element();
    activity.show(first);
    expect(first.hasAttribute("data-scrollbar-active")).toBe(true);
    expect(second.hasAttribute("data-scrollbar-active")).toBe(false);
    vi.advanceTimersByTime(800);
    activity.show(first);
    vi.advanceTimersByTime(800);
    expect(first.hasAttribute("data-scrollbar-active")).toBe(true);
    vi.advanceTimersByTime(500);
    expect(first.hasAttribute("data-scrollbar-active")).toBe(false);
    activity.dispose();
  });
  it("keeps the thumb visible during dragging, then hides and cleans up timers", () => {
    vi.useFakeTimers();
    const activity = createScrollbarActivity();
    const panel = element();
    activity.hold(panel);
    vi.advanceTimersByTime(5000);
    expect(panel.hasAttribute("data-scrollbar-active")).toBe(true);
    activity.release();
    vi.advanceTimersByTime(1300);
    expect(panel.hasAttribute("data-scrollbar-active")).toBe(false);
    activity.show(panel);
    activity.dispose();
    expect(panel.hasAttribute("data-scrollbar-active")).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
});

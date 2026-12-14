/** Minimum scroll needed to reveal a cue within the unobscured panel viewport. */
export function getCueScrollDelta(
  top: number,
  bottom: number,
  visibleTop: number,
  visibleBottom: number,
): number {
  if (top < visibleTop || bottom - top > visibleBottom - visibleTop)
    return top - visibleTop;
  return bottom > visibleBottom ? bottom - visibleBottom : 0;
}

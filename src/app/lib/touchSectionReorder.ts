/** Use row midpoints so dragging doesn't oscillate around a shared edge. */
export function getTouchReorderIndex(
  y: number,
  rows: { top: number; bottom: number }[],
  current: number,
) {
  if (!rows.length) return current;
  if (y < rows[0].top) return 0;
  if (y > rows[rows.length - 1].bottom) return rows.length - 1;
  const target = rows.findIndex((row) => y >= row.top && y <= row.bottom);
  if (target < 0) return current;
  const middle = (rows[target].top + rows[target].bottom) / 2;
  if ((target > current && y < middle) || (target < current && y > middle))
    return current;
  return target;
}

/**
 * The marks while holding a row and dragging over others (design I4-B Z1): every row between the
 * first and the current one takes the state the first row is getting, the others keep the state
 * they had before. Dragging back gives rows back their earlier state.
 *
 * `order` lists the shown rows from top to bottom; `from` and `to` are positions in it.
 */
export function marksAfterDrag(
  order: readonly string[],
  before: ReadonlySet<string>,
  from: number,
  to: number,
  isMarking: boolean,
): ReadonlySet<string> {
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const next = new Set(before);
  order.slice(low, high + 1).forEach((id) => {
    if (isMarking) {
      next.add(id);
    } else {
      next.delete(id);
    }
  });
  return next;
}

/**
 * How far the list scrolls per frame while a finger drags near its upper or lower edge (design
 * I4-B Z1): the deeper into the edge, the faster; 0 outside of it. Negative scrolls up.
 */
export function edgeScrollSpeed(
  y: number,
  edges: { readonly top: number; readonly bottom: number },
  edgeSize: number,
): number {
  if (y < edges.top + edgeSize) {
    return -Math.ceil((edges.top + edgeSize - y) / 4);
  }
  if (y > edges.bottom - edgeSize) {
    return Math.ceil((y - (edges.bottom - edgeSize)) / 4);
  }
  return 0;
}

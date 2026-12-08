import { useEffect, useEffectEvent, useRef, type RefObject } from 'react';
import { edgeScrollSpeed, marksAfterDrag } from './dragMarking';

// Design I4-B Z1: how long a finger rests on a row before dragging marks; moving further than
// the slop before that scrolls as usual.
const HOLD_MS = 400;
const SLOP_PX = 10;
// Near the upper edge of the view or the buttons below, the list scrolls along.
const EDGE_PX = 64;
const VIBRATE_MS = 12;
type Drag = {
  readonly from: number;
  to: number;
  readonly before: ReadonlySet<string>;
  readonly isMarking: boolean;
  readonly startX: number;
  readonly startY: number;
  x: number;
  y: number;
  isActive: boolean;
  hasMoved: boolean;
};

function scrollerOf(element: HTMLElement): HTMLElement | null {
  for (let up = element.parentElement; up !== null; up = up.parentElement) {
    const { overflowY } = getComputedStyle(up);
    if (overflowY === 'auto' || overflowY === 'scroll') {
      return up;
    }
  }
  return null;
}

/**
 * Marking many rows at once (design I4-B Z1): hold a row for a moment, then drag over others
 * without lifting the finger; near the edges the list scrolls along. With a mouse the same.
 * Rows carry their id in `data-mark-id` inside the element of `listRef`; `order` lists the shown
 * ids from top to bottom; `isReady` once the list is shown. `isClickOfDrag` tells a click on a row
 * that it only ends a drag (the mouse button or a finger released after holding) and does nothing.
 * `onDragStart` comes when the hold turns into marking, before the first change.
 */
export function useDragMarking({
  isReady,
  order,
  marks,
  onChange,
  onDragStart,
}: {
  readonly isReady: boolean;
  readonly order: readonly string[];
  readonly marks: ReadonlySet<string>;
  readonly onChange: (marks: ReadonlySet<string>) => void;
  readonly onDragStart?: () => void;
}): {
  readonly listRef: RefObject<HTMLDivElement | null>;
  readonly footerRef: RefObject<HTMLDivElement | null>;
  readonly isClickOfDrag: () => boolean;
} {
  const listRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);
  // Set when a drag ends, so that the click the release may cause changes nothing; the next touch
  // or press starts afresh.
  const isDragEnding = useRef(false);
  const current = useEffectEvent(() => ({ order, marks }));
  const change = useEffectEvent(onChange);
  const started = useEffectEvent(() => {
    onDragStart?.();
  });

  // Touch and mouse events (external system). The touch listener must not be passive, so that
  // dragging after the hold marks rows instead of scrolling the page.
  useEffect(() => {
    const list = listRef.current;
    const view = list?.ownerDocument.defaultView;
    if (list === null || view === null || view === undefined) {
      return;
    }
    // Fixed for the closures below.
    const area: HTMLDivElement = list;
    const win: Window = view;
    const doc = area.ownerDocument;
    let drag: Drag | null = null;
    let hold: number | undefined;
    let frame: number | undefined;

    function indexOfRow(element: Element | null): number {
      const row = element?.closest('[data-mark-id]');
      if (row === null || row === undefined || !area.contains(row)) {
        return -1;
      }
      return current().order.indexOf(row.getAttribute('data-mark-id') ?? '');
    }
    function apply(to: number): void {
      if (drag === null) {
        return;
      }
      drag.to = to;
      change(marksAfterDrag(current().order, drag.before, drag.from, to, drag.isMarking));
    }
    function follow(): void {
      if (drag === null) {
        return;
      }
      const index = indexOfRow(doc.elementFromPoint(drag.x, drag.y));
      if (index >= 0 && index !== drag.to) {
        apply(index);
      }
    }
    function scrollAtEdge(): void {
      if (drag?.isActive !== true) {
        return;
      }
      const scroller = scrollerOf(area);
      // Only once the finger moves: holding a row near an edge does not scroll by itself.
      if (scroller !== null && drag.hasMoved) {
        const box = scroller.getBoundingClientRect();
        const footerTop = footerRef.current?.getBoundingClientRect().top ?? box.bottom;
        const speed = edgeScrollSpeed(
          drag.y,
          { top: box.top, bottom: Math.min(box.bottom, footerTop) },
          EDGE_PX,
        );
        if (speed !== 0) {
          scroller.scrollTop += speed;
          follow();
        }
      }
      frame = win.requestAnimationFrame(scrollAtEdge);
    }
    function activate(): void {
      if (drag === null) {
        return;
      }
      drag.isActive = true;
      started();
      if ('vibrate' in win.navigator) {
        win.navigator.vibrate(VIBRATE_MS);
      }
      apply(drag.from);
      frame = win.requestAnimationFrame(scrollAtEdge);
    }
    function begin(target: EventTarget | null, x: number, y: number): void {
      const from = target instanceof Element ? indexOfRow(target) : -1;
      const id = current().order[from];
      if (id === undefined) {
        return;
      }
      const before = current().marks;
      const isMarking = !before.has(id);
      drag = {
        from,
        to: from,
        before,
        isMarking,
        startX: x,
        startY: y,
        x,
        y,
        isActive: false,
        hasMoved: false,
      };
      hold = win.setTimeout(activate, HOLD_MS);
    }
    function move(x: number, y: number, event: Event): void {
      if (drag === null) {
        return;
      }
      drag.x = x;
      drag.y = y;
      const distance = Math.hypot(x - drag.startX, y - drag.startY);
      if (!drag.isActive) {
        if (distance > SLOP_PX) {
          stop();
        }
        return;
      }
      // Once the browser scrolls, the move can no longer be stopped; trying it only warns.
      if (event.cancelable) {
        event.preventDefault();
      }
      drag.hasMoved ||= distance > SLOP_PX;
      follow();
    }
    function stop(): void {
      win.clearTimeout(hold);
      if (frame !== undefined) {
        win.cancelAnimationFrame(frame);
      }
      frame = undefined;
      drag = null;
    }
    function end(): void {
      if (drag?.isActive === true) {
        isDragEnding.current = true;
      }
      stop();
    }

    function onTouchStart(event: TouchEvent): void {
      isDragEnding.current = false;
      const touch = event.touches[0];
      if (event.touches.length !== 1 || touch === undefined) {
        stop();
        return;
      }
      begin(event.target, touch.clientX, touch.clientY);
    }
    function onTouchMove(event: TouchEvent): void {
      const touch = event.touches[0];
      if (touch !== undefined) {
        move(touch.clientX, touch.clientY, event);
      }
    }
    // Fingers go through the touch events; the pointer events only serve a mouse.
    function onPointerDown(event: PointerEvent): void {
      isDragEnding.current = false;
      if (event.pointerType === 'mouse' && event.button === 0) {
        begin(event.target, event.clientX, event.clientY);
      }
    }
    // A key press on a row is never the end of a drag.
    function onKeyDown(): void {
      isDragEnding.current = false;
    }
    function onPointerMove(event: PointerEvent): void {
      if (event.pointerType === 'mouse') {
        move(event.clientX, event.clientY, event);
      }
    }
    function onPointerUp(event: PointerEvent): void {
      if (event.pointerType === 'mouse') {
        end();
      }
    }
    area.addEventListener('touchstart', onTouchStart, { passive: true });
    area.addEventListener('touchmove', onTouchMove, { passive: false });
    area.addEventListener('touchend', end);
    area.addEventListener('touchcancel', stop);
    area.addEventListener('pointerdown', onPointerDown);
    area.addEventListener('keydown', onKeyDown);
    doc.addEventListener('pointermove', onPointerMove);
    doc.addEventListener('pointerup', onPointerUp);
    return () => {
      stop();
      area.removeEventListener('touchstart', onTouchStart);
      area.removeEventListener('touchmove', onTouchMove);
      area.removeEventListener('touchend', end);
      area.removeEventListener('touchcancel', stop);
      area.removeEventListener('pointerdown', onPointerDown);
      area.removeEventListener('keydown', onKeyDown);
      doc.removeEventListener('pointermove', onPointerMove);
      doc.removeEventListener('pointerup', onPointerUp);
    };
  }, [isReady]);

  return {
    listRef,
    footerRef,
    isClickOfDrag: () => {
      const isEnding = isDragEnding.current;
      isDragEnding.current = false;
      return isEnding;
    },
  };
}

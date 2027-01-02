import { act, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useIsClamped } from './useIsClamped';

const BOX = new DOMRect(0, 0, 130, 26);
// Where a browser draws the last character: in the box, below it, or without a width (WebKit).
const SHOWN = new DOMRect(40, 13, 7, 13);
const BELOW = new DOMRect(40, 39, 7, 13);
const LEFT_OUT = new DOMRect(130, 13, 0, 13);

let resize: (() => void) | null = null;
let measured: string[] = [];

// jsdom has no layout: each text gets the place of its last character from `places`.
function drawEnds(places: Readonly<Record<string, DOMRect>>): void {
  Object.defineProperty(Range.prototype, 'getClientRects', {
    configurable: true,
    value(this: Range) {
      const text = this.startContainer.textContent ?? '';
      measured.push(text.slice(this.startOffset, this.endOffset));
      return [places[text] ?? SHOWN];
    },
  });
}

function Card({ children }: { readonly children: React.ReactNode }): React.JSX.Element {
  const ref = useRef<HTMLLIElement>(null);
  const isClamped = useIsClamped(ref);
  return (
    <li ref={ref} data-testid="card">
      <small data-clamp>{children}</small>
      {isClamped && <button type="button">compare</button>}
    </li>
  );
}

function clampedCards(): boolean[] {
  return screen.getAllByTestId('card').map((card) => card.querySelector('button') !== null);
}

describe('useIsClamped (I4-F, cut texts of a comparison)', () => {
  beforeEach(() => {
    measured = [];
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(BOX);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        readonly observe = vi.fn();
        readonly disconnect = vi.fn();
        constructor(callback: () => void) {
          resize = callback;
        }
      },
    );
  });

  afterEach(() => {
    Reflect.deleteProperty(Range.prototype, 'getClientRects');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('tells a cut text in every browser: its end lies below the box or has no width', () => {
    drawEnds({ 'below the box': BELOW, 'left out by WebKit': LEFT_OUT, ', Ben': LEFT_OUT });
    render(
      <ul>
        <Card>below the box</Card>
        <Card>left out by WebKit</Card>
        <Card>shown</Card>
        <Card>
          <span>Anna</span>
          <span>, Ben</span>
        </Card>
      </ul>,
    );
    expect(clampedCards()).toEqual([true, true, false, true]);
  });

  it('looks at the last whole character, without spaces after it', () => {
    drawEnds({});
    render(<Card>{'Anna 👨‍👩‍👧 '}</Card>);
    expect(measured).toEqual(['👨‍👩‍👧']);
  });

  it('measures again when the card changes its size', () => {
    drawEnds({ note: SHOWN });
    render(<Card>note</Card>);
    expect(clampedCards()).toEqual([false]);

    drawEnds({ note: BELOW });
    act(() => {
      resize?.();
    });
    expect(clampedCards()).toEqual([true]);
  });
});

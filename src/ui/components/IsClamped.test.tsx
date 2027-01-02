import { act, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useIsClamped } from './useIsClamped';

const SHOWN_HEIGHT = 26;
const LONG = 'a text of four lines';

// jsdom has no layout. Like newer WebKit: the whole height only shows once the clamp is lifted.
let wholeHeight = 52;
function heightOf(element: Element): number {
  const isLifted =
    element instanceof HTMLElement &&
    element.style.getPropertyValue('-webkit-line-clamp') === 'none';
  return element.textContent === LONG && isLifted ? wholeHeight : SHOWN_HEIGHT;
}

let resize: (() => void) | null = null;

function Card({ name, text }: { readonly name: string; readonly text: string }): React.JSX.Element {
  const ref = useRef<HTMLLIElement>(null);
  const isClamped = useIsClamped(ref);
  return (
    <li ref={ref} aria-label={name}>
      <small data-clamp>{text}</small>
      {isClamped && <button type="button">{name}</button>}
    </li>
  );
}

function buttons(): (string | null)[] {
  return screen.queryAllByRole('button').map((button) => button.textContent);
}

describe('useIsClamped (I4-F, cut texts of a comparison)', () => {
  beforeEach(() => {
    wholeHeight = 52;
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(SHOWN_HEIGHT);
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (
      this: Element,
    ) {
      return heightOf(this);
    });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        readonly targets = new Set<Element>();
        constructor(callback: (entries: { target: Element }[]) => void) {
          resize = () => {
            callback([...this.targets].map((target) => ({ target })));
          };
        }
        observe(target: Element): void {
          this.targets.add(target);
        }
        unobserve(target: Element): void {
          this.targets.delete(target);
        }
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('tells a cut text even if the browser leaves the cut lines out of scrollHeight; then again after a resize', () => {
    render(
      <ul>
        <Card name="first" text={LONG} />
        <Card name="second" text="short" />
        <Card name="third" text={LONG} />
      </ul>,
    );
    expect(buttons()).toEqual(['first', 'third']);
    // Measuring leaves no trace at the texts.
    for (const text of screen.getAllByText(LONG)) {
      expect(text.style).toHaveLength(0);
    }

    wholeHeight = SHOWN_HEIGHT;
    act(() => {
      resize?.();
    });
    expect(buttons()).toEqual([]);
  });
});

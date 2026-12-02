import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { closeKeyboardOnEnter, emptyFieldChain, fieldChain } from './fieldChain';

function Chain({
  order,
  readOnly = [],
  onSubmit,
}: {
  readonly order: readonly string[];
  readonly readOnly?: readonly string[];
  readonly onSubmit: () => void;
}): React.JSX.Element {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {/* Shown in a different order than the chain, like rows sorted by points. */}
      {['C', 'A', 'B'].map((name) => (
        <input
          key={name}
          aria-label={name}
          readOnly={readOnly.includes(name)}
          {...fieldChain('points', order.indexOf(name), order.length)}
        />
      ))}
      <input aria-label="single" enterKeyHint="done" onKeyDown={closeKeyboardOnEnter} />
      <textarea aria-label="notes" />
    </form>
  );
}

describe('K-22 the keyboard moves on within a section', () => {
  it('labels the key "next" and "done" in the last field', () => {
    render(<Chain order={['A', 'B', 'C']} onSubmit={vi.fn()} />);
    expect(screen.getByRole('textbox', { name: 'A' })).toHaveAttribute('enterkeyhint', 'next');
    expect(screen.getByRole('textbox', { name: 'C' })).toHaveAttribute('enterkeyhint', 'done');
  });

  it('Enter moves in the order of the chain, not of the screen, and closes after the last', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Chain order={['A', 'B', 'C']} onSubmit={onSubmit} />);
    await user.click(screen.getByRole('textbox', { name: 'A' }));
    await user.keyboard('{Enter}');
    expect(screen.getByRole('textbox', { name: 'B' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('textbox', { name: 'C' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(document.body).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('skips a field that cannot be typed into', async () => {
    const user = userEvent.setup();
    render(<Chain order={['A', 'B', 'C']} readOnly={['B']} onSubmit={vi.fn()} />);
    await user.click(screen.getByRole('textbox', { name: 'A' }));
    await user.keyboard('{Enter}');
    expect(screen.getByRole('textbox', { name: 'C' })).toHaveFocus();
  });

  it('a field of its own only closes the keyboard and never stores', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Chain order={['A', 'B', 'C']} onSubmit={onSubmit} />);
    await user.click(screen.getByRole('textbox', { name: 'single' }));
    await user.keyboard('{Enter}');
    expect(document.body).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

function Gaps({
  values,
  readOnly = [],
}: {
  readonly values: Readonly<Record<string, string>>;
  readonly readOnly?: readonly string[];
}): React.JSX.Element {
  const names = Object.keys(values);
  return (
    <form>
      {names.map((name) => (
        <input
          key={name}
          aria-label={name}
          readOnly={readOnly.includes(name)}
          defaultValue={values[name]}
          {...emptyFieldChain(
            'points',
            names.some((other) => other !== name && (values[other] ?? '').trim() === ''),
          )}
        />
      ))}
      <input aria-label="other chain" {...fieldChain('duration', 0, 1)} />
    </form>
  );
}

describe('K-32 "Weiter" only fills the empty fields, from the top', () => {
  it('labels the key "next" while another field is empty, else "done"', () => {
    render(<Gaps values={{ A: '3', B: '', C: '' }} />);
    expect(screen.getByRole('textbox', { name: 'A' })).toHaveAttribute('enterkeyhint', 'next');
    expect(screen.getByRole('textbox', { name: 'B' })).toHaveAttribute('enterkeyhint', 'next');
  });

  it('labels the key "done" when every other field is filled', () => {
    render(<Gaps values={{ A: '3', B: '5', C: '' }} />);
    expect(screen.getByRole('textbox', { name: 'C' })).toHaveAttribute('enterkeyhint', 'done');
    expect(screen.getByRole('textbox', { name: 'A' })).toHaveAttribute('enterkeyhint', 'next');
  });

  it('Enter skips filled fields and moves to the topmost empty one, also above', async () => {
    const user = userEvent.setup();
    render(<Gaps values={{ A: '', B: '7', C: '', D: '' }} />);
    await user.click(screen.getByRole('textbox', { name: 'D' }));
    await user.keyboard('4{Enter}');
    expect(screen.getByRole('textbox', { name: 'A' })).toHaveFocus();
    await user.keyboard('1{Enter}');
    expect(screen.getByRole('textbox', { name: 'C' })).toHaveFocus();
    await user.keyboard('2{Enter}');
    // Nothing is empty any more: the key only closes the keyboard, never the other chain.
    expect(document.body).toHaveFocus();
  });

  it('a field that cannot be typed into is never chosen', async () => {
    const user = userEvent.setup();
    render(<Gaps values={{ A: '', B: '', C: '' }} readOnly={['B']} />);
    await user.click(screen.getByRole('textbox', { name: 'A' }));
    await user.keyboard('{Enter}');
    expect(screen.getByRole('textbox', { name: 'C' })).toHaveFocus();
  });

  it('Enter while composing a word does nothing', async () => {
    const user = userEvent.setup();
    render(<Gaps values={{ A: '', B: '' }} />);
    const field = screen.getByRole('textbox', { name: 'A' });
    await user.click(field);
    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
    expect(field).toHaveFocus();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { closeKeyboardOnEnter, fieldChain } from './fieldChain';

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

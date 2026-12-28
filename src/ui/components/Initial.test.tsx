import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Initial } from './Initial';

describe('K-43 the sign of a person', () => {
  it.each([
    ['Anna', 'A'],
    ['Änne', 'Ä'],
    ['🦊 Fuchs', '🦊'],
  ])('shows the first letter of "%s", an emoji whole', (name, sign) => {
    const { container } = render(<Initial name={name} />);
    expect(container.textContent).toBe(sign);
  });
});

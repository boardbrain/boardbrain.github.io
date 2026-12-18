import { describe, expect, it } from 'vitest';
import { ACCENT_COLORS, THEMES } from '@/core/settings';
import tokens from './tokens.css?raw';

describe('US-GB-01 designs and accents of the settings', () => {
  it('has a block in the design tokens for every design and accent (NFA-GB-03)', () => {
    const themes = [...tokens.matchAll(/data-theme='([a-z]+)'/g)].map((match) => match[1]);
    const accents = [...tokens.matchAll(/data-accent='([a-z]+)'/g)].map((match) => match[1]);
    expect(themes).toEqual([...THEMES]);
    expect(accents).toEqual([...ACCENT_COLORS]);
  });
});

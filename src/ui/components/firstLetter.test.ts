import { describe, expect, it } from 'vitest';
import { firstLetter } from './firstLetter';

describe('K-43 first letter of a name', () => {
  it.each([
    ['Anna', 'A'],
    ['anna', 'a'],
    ['Änne', 'Ä'],
    // The accent as a character of its own, as some keyboards send it.
    ['A\u0308nne', 'A\u0308'],
    ['Anna 🦊', 'A'],
    ['7 Zwerge', '7'],
  ])('takes the letter of "%s"', (name, letter) => {
    expect(firstLetter(name)).toBe(letter);
  });

  it.each([
    ['🦊 Fuchs', '🦊'],
    ['👍🏽 Ben', '👍🏽'],
    ['👨‍👩‍👧 Familie', '👨‍👩‍👧'],
    ['🇩🇪 Team', '🇩🇪'],
    ['❤️ Clara', '❤️'],
    ['🎲', '🎲'],
  ])('takes the whole emoji of "%s"', (name, emoji) => {
    expect(firstLetter(name)).toBe(emoji);
  });

  it('is empty without a name', () => {
    expect(firstLetter('')).toBe('');
  });
});

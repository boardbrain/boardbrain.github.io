const LETTERS = new Intl.Segmenter('de', { granularity: 'grapheme' });

/**
 * The first character of a name as a person sees it, also for an emoji or an accented letter: the
 * sign of a person in every coin and seat and the picture of a custom game. `charAt(0)` would cut
 * an emoji in half and show a replacement character (K-43).
 */
export function firstLetter(name: string): string {
  for (const { segment } of LETTERS.segment(name)) {
    return segment;
  }
  return '';
}

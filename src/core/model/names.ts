const COLLATOR = new Intl.Collator('de-DE', { sensitivity: 'base', numeric: true });
// Tie-breaker for names that differ only in case or accents, so the order is always the same.
const EXACT_COLLATOR = new Intl.Collator('de-DE', { sensitivity: 'variant', numeric: true });

/**
 * Stored form of a name: Unicode-normalised and without spaces at the start and end
 * (Specification 3.4).
 */
export function cleanName(name: string): string {
  return name.normalize('NFC').trim();
}

/**
 * True if the name is empty or consists of spaces only (US-PG-01 AK-2).
 */
export function isBlankName(name: string): boolean {
  return cleanName(name) === '';
}

function comparableName(name: string): string {
  return cleanName(name).toLocaleLowerCase('de-DE');
}

/**
 * Compares names ignoring upper and lower case and spaces at the start and end
 * (Specification 3.4, US-PG-01 AK-3, US-SP-02 AK-2).
 */
export function isSameName(a: string, b: string): boolean {
  return comparableName(a) === comparableName(b);
}

/**
 * True if one of the names equals the given name in the sense of `isSameName`.
 */
export function containsName(names: readonly string[], name: string): boolean {
  return names.some((existing) => isSameName(existing, name));
}

// What stands before the first letter or digit, e.g. an emoji with its space: "🦊 Fuchs".
const BEFORE_FIRST_LETTER = /^[^\p{L}\p{N}]+/u;

function sortedAs(name: string): string {
  return name.replace(BEFORE_FIRST_LETTER, '');
}

/**
 * The alphabetical order of two names in German, ignoring case; numbers in names are sorted by
 * value ("Spiel 2" before "Spiel 10"). An emoji or a sign at the start does not count: "🦊 Fuchs"
 * stands at F (K-43); names of emojis alone come first. Names that differ only in case or in such
 * a sign keep a fixed order ("anna" before "Anna").
 */
export function compareNames(a: string, b: string): number {
  return COLLATOR.compare(sortedAs(a), sortedAs(b)) || EXACT_COLLATOR.compare(a, b);
}

/**
 * Returns the items sorted alphabetically by name (`compareNames`).
 */
export function sortByName<T extends { readonly name: string }>(items: readonly T[]): T[] {
  return items.toSorted((a, b) => compareNames(a.name, b.name));
}

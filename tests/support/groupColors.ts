import { normalizeColors, type ColorScheme, type MemberColors } from '@/core/model';

/**
 * Colours of a new group with `memberCount` members, as the table editor gives them: in the
 * order of the palette (US-PG-03 AK-1). Only tests need all colours of a group at once.
 */
export function defaultColors(memberCount: number, scheme: ColorScheme): MemberColors[] {
  return normalizeColors(
    Array.from({ length: memberCount }, () => ({})),
    scheme,
  );
}

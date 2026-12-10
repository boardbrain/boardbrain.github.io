import { err, ok, type Result } from '@/core/shared';
import type { ExportFile } from './format';
import { integrityProblems, type GameCatalog } from './integrity';
import { FORMAT_CHAIN, readExportFile, type ExportReadError, type FormatChain } from './read';

/**
 * Largest file the import reads (Development Guidelines 9, R10 of I4-E): 10 MB, more than 15 000
 * matches at about 0.6 KB each.
 */
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

/**
 * Why a file cannot be imported (US-EI-03 AK-4, AK-10): the reasons of reading an export file and
 * `file-too-large` for a file over {@link MAX_IMPORT_BYTES}, which is never read.
 */
export type ImportReadError = ExportReadError | 'file-too-large';

// Byte order mark some editors on Windows write at the start of a text file (R10).
const BYTE_ORDER_MARK = String.fromCodePoint(0xfeff);

function parseJson(text: string): Result<unknown, 'not-an-export'> {
  try {
    const parsed: unknown = JSON.parse(text);
    return ok(parsed);
  } catch {
    // Not JSON at all, e.g. a photo or a text: no BoardBrain file.
    return err('not-an-export');
  }
}

/**
 * Phase 1 of the import (Architecture 8.4): reads the text of a file, checks marker, format
 * version, schema and references (`readExportFile`) and every rule of the app on its data
 * (`integrityProblems`). A file that breaks any rule is rejected completely and changes nothing
 * (Specification 3.9 rule 6, US-EI-03 AK-10). An edition or mode this app does not know counts
 * as a newer format, so the user is asked to update the app (US-EI-03 AK-4, R9).
 * @param chain Only tests pass another chain.
 */
export function parseImportText(
  text: string,
  catalog: GameCatalog,
  chain: FormatChain = FORMAT_CHAIN,
): Result<ExportFile, ImportReadError> {
  if (text.length > MAX_IMPORT_BYTES) {
    return err('file-too-large');
  }
  const json = parseJson(text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text);
  if (!json.ok) {
    return json;
  }
  const read = readExportFile(
    json.value,
    { builtInGameIds: new Set(catalog.builtIn.keys()) },
    chain,
  );
  if (!read.ok) {
    return read;
  }
  const problems = integrityProblems(read.value.data, catalog);
  if (problems.some((found) => found.isUnknownOption)) {
    return err('format-newer');
  }
  return problems.length === 0 ? read : err('file-invalid');
}

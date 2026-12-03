/**
 * Public interface of the module `core/exchange`: export format, schema, migration chain, import analysis (FA-EI-*).
 *
 * Other modules import only through this file (Architecture 4.3).
 */
export {
  buildFullBackup,
  buildPartialExport,
  buildSnapshotContent,
  type ExportContext,
  type ScopeNotFoundError,
} from './build';
export { exportFileName, fileNamePart, type FileNameScope } from './fileName';
export {
  CURRENT_FORMAT_VERSION,
  type DataOnlyFile,
  type ExportAppState,
  type ExportFile,
  type ExportSettings,
  type FullBackupFile,
  type PartialScope,
  type UserData,
} from './format';
export {
  readExportFile,
  type ExportReadError,
  type FormatChain,
  type FormatMigration,
  type ReadContext,
} from './read';

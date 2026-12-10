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
export {
  analyzeImport,
  checkImportConflicts,
  isEmptyUserData,
  NO_DECISIONS,
  type AnswerProblem,
  type BlockReason,
  type Choice,
  type FileConflictError,
  type GameChoice,
  type GameSetting,
  type GameSettingQuestion,
  type GroupChoice,
  type ImportAnalysis,
  type ImportDecision,
  type ImportDecisions,
  type ImportInput,
  type ImportQuestion,
  type MemberChoice,
  type SettingChoice,
  type SettledRecord,
} from './importAnalysis';
export {
  NO_ANSWERS,
  questionPrint,
  settleAnswers,
  withAnswer,
  type ImportAnswers,
} from './importAnswers';
export {
  duplicateHint,
  suggestedDuplicate,
  SUGGESTION_MINUTES,
  type DuplicateHint,
  type PointsComparison,
} from './importDuplicates';
export {
  importDetails,
  type ImportDetails,
  type ImportedEntry,
  type ImportedGame,
  type ImportedGroup,
  type ImportMapping,
  type ImportMappings,
} from './importDetails';
export { MAX_IMPORT_BYTES, parseImportText, type ImportReadError } from './importFile';
export {
  planImport,
  type DecisionsIncompleteError,
  type ImportPlan,
  type ImportSummary,
  type KindSummary,
  type PlanContext,
} from './importPlan';
export { SELECT_ALL, selectImportData, type ImportSelection } from './importSelection';
export {
  integrityProblems,
  type BuiltInGame,
  type GameCatalog,
  type IntegrityProblem,
} from './integrity';

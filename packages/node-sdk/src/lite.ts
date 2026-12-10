export { XYCodeHarness } from '#/xy-code-harness';
export type { XYCodeHarnessEnvironmentOptions } from '#/xy-code-harness';
export { Session } from '#/session';
export { XYCodeAuthFacade } from '#/auth';
export { SDKRpcClientBase } from '#/rpc';
export type { ConfigSectionChange } from '#/rpc';

export {
  applyCatalogProvider,
  catalogBaseUrl,
  catalogModelToAlias,
  catalogProviderModels,
  CatalogFetchError,
  RegistryImportError,
  DEFAULT_CATALOG_URL,
  fetchCatalog,
  inferWireType,
  loadBuiltInCatalog,
  resolveCatalogImport,
} from '#/catalog';
export type {
  ApplyCatalogProviderOptions,
  Catalog,
  CatalogImportInvalidReason,
  CatalogImportResolution,
  CatalogModel,
  CatalogProviderEntry,
  FetchCatalogOptions,
} from '#/catalog';

export {
  ErrorCodes,
  XYCodeError,
  type XYCodeErrorCode,
  type XYCodeErrorInfo,
  type XYCodeErrorOptions,
  type XYCodeErrorPayload,
  XY_CODE_ERROR_INFO,
  fromXYCodeErrorPayload,
  isXYCodeError,
  toXYCodeErrorPayload,
} from '#/errors';

export {
  flushDiagnosticLogs,
  flushDiagnosticLogsSync,
  log,
  redact,
  resolveGlobalLogPath,
} from '#/logging/index';
export {
  computeUpdateStatus,
  isMissingMarketplaceTokenError,
  isTrustedPluginMarketplaceUrl,
  XY_CODE_PLUGIN_MARKETPLACE_URL_ENV,
  parsePluginMarketplace,
  marketplaceEntryInstallableOnHost,
  marketplaceEntrySupportsClient,
  marketplaceEntryVisibleOnHost,
  pluginClientForIdentity,
  PLUGIN_MARKETPLACE_CLASSIFICATIONS,
  PLUGIN_MARKETPLACE_CLIENTS,
  PLUGIN_MARKETPLACE_TIERS,
  readPluginMarketplace,
  withLatestVersions,
} from '@xy-code/agent-core-v2/app/plugin/marketplace';
export { PluginAvailabilityStore } from '@xy-code/agent-core-v2/app/plugin/availability';
export { resolveConfigPath, resolveXYCodeHome } from '@xy-code/agent-core-v2/app/bootstrap/bootstrap';
export { sameDir } from '@xy-code/agent-core-v2/_base/utils/workdir-slug';
export type { LogContext, LogLevel, LogPayload, Logger } from '#/logging/index';

export { effectiveModelAlias, loadRuntimeConfigSafe } from '#/config/index';
export { limitAgentReplayByTurns } from '#/replay';
export { parseAgentFileText } from '@xy-code/agent-core-v2/project/projectAgentProfileLoader/internal/agentFile';
export { resolveAgentPath } from '@xy-code/agent-core-v2/project/projectAgentProfileLoader/internal/paths';

export { installGlobalProxyDispatcher } from '#/proxy';

export {
  buildImageCompressionCaption,
  gateImageFormatParts,
  IMAGE_BYTE_BUDGET,
  MAX_IMAGE_EDGE_PX,
} from '@xy-code/agent-core-v2/agent/media/image-compress';
export {
  buildUnsupportedImageNotice,
  isModelAcceptedImageMime,
  normalizeImageMime,
  parseImageDataUrl,
} from '@xy-code/agent-core-v2/agent/media/image-format-policy';
export { persistOriginalImage, sessionMediaOriginalsDir } from '@xy-code/agent-core-v2/agent/media/image-originals';
export { compressBase64ForModel, compressImageForModel, ImageLimits } from '#/image';
export type {
  CompressImageOptions,
  CompressImageResult,
  CompressBase64Result,
  ImageCompressionCaptionInput,
  ImageCompressionTelemetry,
} from '#/image';

export { BETA_MASTER_CONFIG_KEY, EXPERIMENTAL_PROFILES, MASTER_ENV } from '#/flag';
export type {
  BetaMasterSwitchSource,
  BetaMasterSwitchState,
  ExperimentalBucketConfig,
  ExperimentalEffectTiming,
  ExperimentalFeatureState,
  ExperimentalFlagMap,
  ExperimentalFlagSource,
  ExperimentalProfile,
  ExperimentalStage,
  ExperimentalSurface,
  FlagDefinition,
  FlagDefinitionInput,
  FlagId,
  FlagSurface,
} from '#/flag';

export type {
  CreatedWorktree,
  CreateWorktreeInput,
  CreateWorktreeOptions,
  InspectWorktreeRemovalInput,
  XYCodeWorktree,
  RemoveWorktreeInput,
  WorkLocation,
  WorktreeCreateEvent,
  WorktreeCreateStep,
  WorktreeListing,
  WorktreeRemovalCheck,
} from '#/worktree';

export {
  buildDaemonFileUrl,
  buildMediaPathTag,
  isDaemonFileUrl,
  matchSingleMediaPathTag,
  parseDaemonFileUrl,
} from '@xy-code/agent-core-v2/agent/media/mediaRef';
export type {
  DaemonFileRef,
  MediaKind,
} from '@xy-code/agent-core-v2/agent/media/mediaRef';

export type {
  FeedbackAttachmentLevel,
  FeedbackAvailability,
  FeedbackSessionPreview,
  FeedbackSubmitInput,
  FeedbackSubmitResult,
} from '@xy-code/agent-core-v2/features/feedback/feedback';
export type {
  XYCodeAuthLoginResult,
  XYCodeAuthLogoutResult,
  XYCodeAuthWorkspaceSwitchResult,
} from '#/auth';
export {
  BUSINESS_MEMBERSHIP_REVOKED_CODES,
  BUSINESS_MEMBERSHIP_REVOKED_MESSAGE,
  isBusinessMembershipRevokedCode,
} from '@xy-code/xy-code-oauth';
export type {
  BusinessMembershipRevokedCode,
  ManagedAccountProfile,
  ManagedAccountProfileResult,
  ManagedWorkspace,
  ManagedWorkspacesResult,
  WorkspaceTarget,
} from '@xy-code/xy-code-oauth';

export * from '#/events';
export type * from '#/types';

export {
  DeviceCodeExpiredError,
  DeviceCodeTimeoutError,
  OAuthAccessDeniedError,
  OAuthConnectionError,
  OAuthError,
  OAuthUnauthorizedError,
  OAuthWorkspaceSwitchError,
  RetryableRefreshError,
} from './errors';
export type { OAuthWorkspaceSwitchErrorOptions } from './errors';

export {
  BUSINESS_MEMBERSHIP_REVOKED_CODES,
  BUSINESS_MEMBERSHIP_REVOKED_MESSAGE,
  BUSINESS_WORKSPACE_DISABLED_ERROR_CODE,
  BUSINESS_WORKSPACE_DISABLED_MESSAGE,
  BusinessMembershipRevokedError,
  describeManagedOAuthFailure,
  isBusinessMembershipRevokedCode,
} from './business-membership';
export type { BusinessMembershipRevokedCode, ManagedOAuthFailureInfo } from './business-membership';

export type {
  DeviceAuthorization,
  DeviceHeaders,
  OAuthFlowConfig,
  OAuthStorageBackend,
  TokenInfo,
  TokenInfoWire,
} from './types';
export { tokenFromWire, tokenToWire } from './types';

export type { TokenStorage } from './storage';
export { FileTokenStorage } from './storage';

export type { DevicePollResult, RefreshOptions } from './oauth';
export {
  pollDeviceToken,
  refreshAccessToken,
  requestDeviceAuthorization,
  switchWorkspaceToken,
  WORKSPACE_SWITCH_GRANT_TYPE,
} from './oauth';

export type { LoginOptions, OAuthManagerOptions, OAuthRefreshOutcome } from './oauth-manager';
export { OAuthManager, defaultRefreshThreshold, newInstanceId } from './oauth-manager';

export {
  assertKimiHostIdentity,
  createKimiDefaultHeaders,
  createKimiDeviceHeaders,
  createKimiDeviceId,
  createKimiUserAgent,
  XY_CODE_CUSTOM_HEADERS_ENV,
  parseXYCodeCustomHeaders,
  readKimiDeviceId,
  replaceUserAgentProduct,
} from './identity';
export type { KimiHostIdentity, KimiIdentityOptions } from './identity';

export { XY_CODE_FLOW_CONFIG } from './constants';

export {
  KIMI_REGION_MARKER_FILENAME,
  KIMI_REGION_PROFILES,
  kimiCdnContentUrl,
  kimiRegionLoginHosts,
  kimiRegionProfile,
  kimiRegionSchema,
  readKimiRegionMarker,
  resolveKimiRegion,
  resolveKimiRegionDetailed,
  resolveKimiRegionFromParts,
  resolveKimiRemoteControlAuth,
} from './region';
export type {
  KimiRegion,
  KimiRegionProfile,
  KimiRegionResolution,
  KimiRegionSource,
  KimiRemoteControlAuth,
  ResolveKimiRegionOptions,
  ResolveKimiRegionParts,
} from './region';

export { createKimiRegionResolver, decideKimiRegion } from './region-resolver';
export type {
  CreateKimiRegionResolverOptions,
  KimiRegionAuthRead,
  KimiRegionAuthSnapshot,
  KimiRegionCacheAction,
  KimiRegionDecideInput,
  KimiRegionDecision,
  KimiRegionResolver,
} from './region-resolver';

export { collectLocalRegionSignals, detectKimiRegionFromLocalSignals } from './region-local';
export type { LocalRegionDetection, LocalRegionSignals } from './region-local';

export {
  applyManagedApiKeyProviderModels,
  applyManagedXYCodeLogoutConfig,
  applyManagedXYCodeConfig,
  clearManagedXYCodeConfig,
  fetchManagedXYCodeModels,
  xyCodeEnvBaseUrl,
  xyCodeEnvOAuthHost,
  XY_CODE_OAUTH_KEY,
  XY_CODE_PLATFORM_ID,
  XY_CODE_PROVIDER_NAME,
  ManagedXYCodeModelsAuthError,
  provisionManagedXYCodeConfig,
  resolveXYCodeLoginAuth,
  resolveXYCodeOAuthKey,
  resolveXYCodeOAuthRef,
  resolveXYCodeRuntimeAuth,
  toManagedModelAlias,
} from './managed-xy-code';
export type {
  FetchManagedXYCodeModelsOptions,
  ManagedXYCodeApplyResult,
  ManagedXYCodeCleanupResult,
  ManagedXYCodeProtocol,
  ManagedKimiEnv,
  ManagedKimiLoginAuth,
  ManagedXYCodeModelInfo,
  ManagedXYCodeProvisionResult,
  ManagedKimiConfigAdapter,
  ManagedKimiConfigShape,
  ManagedKimiOAuthRef,
  ManagedKimiOAuthRefInput,
  ManagedKimiRuntimeAuth,
  ProvisionManagedXYCodeConfigOptions,
} from './managed-xy-code';

export {
  fetchManagedUserInfo,
  xyCodeUserInfoUrl,
  managedUserInfoPhoneSchema,
  managedUserInfoResultSchema,
  managedUserInfoSchema,
  parseManagedUserInfoPayload,
} from './managed-userinfo';
export type {
  FetchManagedUserInfoError,
  FetchManagedUserInfoResult,
  ManagedUserInfo,
  ManagedUserInfoPhone,
  ManagedUserInfoResult,
} from './managed-userinfo';

export {
  boosterWalletInfoSchema,
  fetchManagedUsage,
  formatDuration,
  isManagedXYCodeBaseUrl,
  xyCodeBaseUrl,
  xyCodeUsageUrl,
  managedQuotaEntrySchema,
  managedQuotaSchema,
  managedQuotaUsagesSchema,
  managedUsageResultSchema,
  parseManagedUsagePayload,
} from './managed-usage';
export type {
  BoosterWalletInfo,
  FetchManagedUsageError,
  FetchManagedUsageResult,
  ManagedQuota,
  ManagedQuotaEntry,
  ManagedQuotaUsages,
  ManagedUsageResult,
} from './managed-usage';

export { fetchChatTitle, xyCodeToolsUrl } from './managed-tools';
export type {
  FetchChatTitleError,
  FetchChatTitleOk,
  FetchChatTitleResult,
} from './managed-tools';

export {
  FEEDBACK_PRESIGN_TIMEOUT_MS,
  FEEDBACK_REQUEST_TIMEOUT_MS,
  feedbackActionUrl,
  fetchSubmitFeedback,
  fetchUpdateFeedback,
  xyCodeFeedbackUrl,
} from './managed-feedback';
export type {
  FeedbackAction,
  FetchSubmitFeedbackError,
  FetchSubmitFeedbackOk,
  FetchSubmitFeedbackResult,
  SubmitFeedbackBody,
  UpdateFeedbackBody,
} from './managed-feedback';

export {
  FEEDBACK_COMPLETE_TIMEOUT_MS,
  fetchCompleteFeedbackUpload,
  fetchCreateFeedbackUploadUrl,
  xyCodeFeedbackUploadCompleteUrl,
  xyCodeFeedbackUploadUrl,
} from './managed-feedback-upload';
export type {
  CompleteFeedbackUploadBody,
  CreateFeedbackUploadUrlBody,
  CreateFeedbackUploadUrlResponse,
  FetchCompleteFeedbackUploadResult,
  FetchCreateFeedbackUploadUrlResult,
  FetchFeedbackUploadError,
} from './managed-feedback-upload';

export {
  applyOpenPlatformConfig,
  capabilitiesForModel,
  fetchOpenPlatformModels,
  filterModelsByPrefix,
  getOpenPlatformById,
  isOpenPlatformId,
  OPEN_PLATFORMS,
  OpenPlatformApiError,
} from './open-platform';
export type {
  ApplyOpenPlatformResult,
  OpenPlatformDefinition,
} from './open-platform';

export {
  applyCustomRegistryEntries,
  applyCustomRegistryProvider,
  capabilitiesFromCustomEntry,
  credentialEnvHints,
  CustomRegistryApiError,
  CUSTOM_REGISTRY_DEFAULT_CAPABILITIES,
  CUSTOM_REGISTRY_DEFAULT_MAX_CONTEXT,
  customRegistryReplacementKeys,
  fetchCustomRegistry,
  removeCustomRegistryEntries,
  removeCustomRegistryProvider,
} from './custom-registry';
export type {
  CustomRegistryModelEntry,
  CustomRegistryProviderEntry,
  CustomRegistryProviderType,
  CustomRegistryRemoval,
  CustomRegistryReplacementKeys,
  CustomRegistrySource,
  FetchCustomRegistryOptions,
} from './custom-registry';

export {
  apiKeyEnvMissingMessage,
  credentialConflictMessage,
  declaredProviderCredential,
  reconcileProviderCredentialUpdate,
} from './provider-credential';
export type {
  DeclaredProviderCredential,
  ProviderCredentialReconciliation,
  ProviderCredentialUpdate,
  ProviderCredentialView,
} from './provider-credential';

export {
  activeBusinessWorkspaceName,
  buildManagedAccountProfile,
  fetchManagedAccountProfile,
  fetchManagedWorkspaces,
  formatBusinessWorkspaceName,
  xyCodeWorkspacesUrl,
  parseManagedWorkspacesPayload,
  UNNAMED_BUSINESS_WORKSPACE_NAME,
} from './managed-workspaces';
export type {
  FetchManagedAccountProfileOk,
  FetchManagedWorkspacesError,
  FetchManagedWorkspacesOk,
  ManagedAccountProfile,
  ManagedAccountProfileResult,
  ManagedEndpointFetchOptions,
  ManagedWorkspace,
  ManagedWorkspacesResult,
  WorkspaceTarget,
} from './managed-workspaces';

export { KimiOAuthToolkit, resolveKimiTokenStorageName } from './toolkit';
export type {
  AuthManagedUsageResult,
  AuthManagedUserInfoResult,
  AuthProviderStatus,
  AuthStatus,
  BearerTokenProvider,
  KimiOAuthLoginOptions,
  KimiOAuthLoginResult,
  KimiOAuthLogoutResult,
  KimiOAuthTokenRef,
  KimiOAuthToolkitOptions,
  KimiOAuthWorkspaceOptions,
  KimiOAuthWorkspaceSwitchResult,
} from './toolkit';

export { refreshProviderModels } from './refreshProviderModels';
export type {
  ProviderChange,
  RefreshProviderHost,
  RefreshProviderOptions,
  RefreshProviderScope,
  RefreshResult,
} from './refreshProviderModels';

export type { OAuthTokenTransactionOptions } from './oauth-token-transaction';
export { OAuthTokenTransaction } from './oauth-token-transaction';

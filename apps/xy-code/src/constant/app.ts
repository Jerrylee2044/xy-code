import { ErrorCodes, type ClientKind, type HostUiCapability } from '@moonshot-ai/xy-code-sdk/lite';

import { currentKimiManagedRuntimeAuth, currentKimiProfile } from '#/utils/region';

export const PRODUCT_NAME = 'XY Code';
export const CLI_COMMAND_NAME = 'xycode';
export const PROCESS_NAME = 'xy-code';

export const CLI_USER_AGENT_PRODUCT = 'xy-code-cli';
export const CLI_MSH_PLATFORM = 'xy_code_cli';
export const CLI_CLIENT_KIND = 'cli' satisfies ClientKind;
export const CLI_UI_MODE = 'shell';
export const TUI_HOST_UI_CAPABILITIES: readonly HostUiCapability[] = ['update_panel'];
export const WEB_UI_MODE = 'web';
export const WEB_USER_AGENT_SUFFIX = 'web';

export const CLI_SHUTDOWN_TIMEOUT_MS = 3000;

export const PROMPT_CLEANUP_TIMEOUT_MS = 8000;

export const HEADLESS_FORCE_EXIT_GRACE_MS = 2000;

export const HEADLESS_STDIO_DRAIN_TIMEOUT_MS = 10000;

export const NPM_PACKAGE_NAME = '@moonshot-ai/xy-code';

export const XY_CODE_HOME_ENV = 'XY_CODE_HOME';
export const XY_CODE_DATA_DIR_NAME = '.xy-code';
export const XY_CODE_CACHE_DIR_NAME = 'cache';
export const XY_CODE_UPDATE_DIR_NAME = 'updates';
export const XY_CODE_BIN_DIR_NAME = 'bin';
export const XY_CODE_UPDATE_STATE_FILE_NAME = 'latest.json';
export const XY_CODE_UPDATE_INSTALL_STATE_FILE_NAME = 'install.json';
export const XY_CODE_UPDATE_INSTALL_LOCK_FILE_NAME = 'install.lock';
export const XY_CODE_UPDATE_ROLLOUT_LOG_FILE_NAME = 'rollout.log';
export const XY_CODE_PLUGIN_UPDATE_NOTICE_STATE_FILE_NAME = 'plugin-notices.json';
export const XY_CODE_NATIVE_STAGING_DIR_NAME = '.staging';
export const XY_CODE_NATIVE_STAGED_STATE_FILE_NAME = 'staged.json';
export const XY_CODE_UPDATE_REEXEC_ENV = 'XY_CODE_UPDATE_REEXEC';
export const XY_CODE_INPUT_HISTORY_DIR_NAME = 'user-history';
export const XY_CODE_BANNER_DIR_NAME = 'banner';
export const XY_CODE_BANNER_STATE_FILE_NAME = 'state.json';
export const XY_CODE_RECOMMENDED_EFFORT_STATE_FILE_NAME = 'recommended-effort-state.json';
export const XY_CODE_MODEL_MIGRATION_STATE_FILE_NAME = 'model-migrations.json';
export const XY_CODE_TUI_MODE_PROMPT_STATE_FILE_NAME = 'tui-mode-prompt.json';

export const DEFAULT_OAUTH_PROVIDER_NAME = 'managed:xy-code';

export const OAUTH_LOGIN_REQUIRED_CODE = ErrorCodes.AUTH_LOGIN_REQUIRED;

export const FEEDBACK_ISSUE_URL = 'https://github.com/Jerrylee2044/xy-code/issues';
export function xyCodeSignupUrl(): string {
  return `${currentKimiProfile().siteBase}/code`;
}

export const FEEDBACK_VERSION_PREFIX = 'xy-code-';

export const FEEDBACK_TELEMETRY_EVENT = 'feedback_submitted';

export function xyCodeCdnBase(): string {
  return currentKimiProfile().cdnBase;
}
export function xyCodeCdnLatestUrl(): string {
  return `${xyCodeCdnBase()}/latest`;
}
export function xyCodeCdnLatestJsonUrl(): string {
  return `${xyCodeCdnBase()}/latest.json`;
}
export function xyCodeCdnCanaryChannelUrl(): string {
  return `${xyCodeCdnBase()}/channels/canary.json`;
}
export function xyCodeCdnStableChannelUrl(): string {
  return `${xyCodeCdnBase()}/channels/stable.json`;
}
export function xyCodeCdnBinariesBase(): string {
  return `${xyCodeCdnBase()}/binaries`;
}
export {
  isTrustedPluginMarketplaceUrl as isTrustedXYCodePluginMarketplace,
  XY_CODE_PLUGIN_MARKETPLACE_URL_ENV,
} from '@moonshot-ai/xy-code-sdk/lite';
export function xyCodePluginMarketplaceUrl(): string {
  const auth = currentKimiManagedRuntimeAuth();
  const baseUrl = (auth.baseUrl ?? currentKimiProfile().baseUrl).trim().replace(/\/+$/, '');
  return `${baseUrl}/plugins/marketplace`;
}
export const MARKETPLACE_VERSION_LOOKUP_TIMEOUT_MS = 5000;
export const INTERACTIVE_UPDATE_CHECK_TIMEOUT_MS = 10_000;
export const QUOTA_CONSUMING_PLUGIN_IDS: readonly string[] = ['kimi-datasource'];
export function xyCodeInstallShUrl(): string {
  return `${xyCodeCdnBase()}/install.sh`;
}
export function xyCodeInstallPs1Url(): string {
  return `${xyCodeCdnBase()}/install.ps1`;
}
export function xyCodeOfficialInstallUrl(): string {
  return `${currentKimiProfile().siteBase}/code`;
}

export function nativeInstallCommandUnix(): string {
  return `curl -fsSL ${xyCodeInstallShUrl()} | bash`;
}
export function nativeInstallCommandWin(): string {
  return `irm ${xyCodeInstallPs1Url()} | iex`;
}

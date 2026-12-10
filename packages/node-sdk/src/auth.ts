import {
  loadRuntimeConfigSafe,
  readConfigFile,
  readConfigFileForUpdate,
  writeConfigFile,
  type XYCodeConfig,
  type OAuthRef,
} from '#/config/index';
import { timeoutOutcome } from '@xy-code/agent-core-v2/_base/utils/promise';
import {
  applyManagedXYCodeConfig,
  applyManagedXYCodeLogoutConfig,
  describeManagedOAuthFailure,
  DeviceCodeExpiredError,
  DeviceCodeTimeoutError,
  XY_CODE_PROVIDER_NAME,
  XYCodeOAuthToolkit,
  xyCodeRegionLoginHosts,
  OAuthError,
  resolveXYCodeLoginAuth,
  resolveXYCodeRuntimeAuth,
  type AuthManagedUsageResult,
  type AuthManagedUserInfoResult,
  type AuthStatus,
  type BearerTokenProvider,
  type DeviceAuthorization,
  type XYCodeHostIdentity,
  type XYCodeOAuthLoginOptions,
  type XYCodeRegion,
  type ManagedAccountProfile,
  type ManagedXYCodeConfigAdapter,
  type ManagedAccountProfileResult,
  type ManagedXYCodeConfigShape,
  type ManagedWorkspacesResult,
  type OAuthRefreshOutcome,
  type WorkspaceTarget,
} from '@xy-code/xy-code-oauth';

import { mapOAuthTokenError } from '#/oauth-error';
import type { TelemetryClient } from '#/telemetry';

export type XYCodeAuthLoginOptions = Omit<XYCodeOAuthLoginOptions, 'provisionConfig'> & {
  /**
   * Explicit region choice from the login UI ('mainland-cn' / 'global'). Maps
   * to the region profile's OAuth/API hosts — including for 'mainland-cn', so
   * switching back overrides a persisted global login. Yields to
   * `XY_CODE_OAUTH_HOST` / `XY_CODE_BASE_URL` env overrides and to
   * explicit `oauthHost` / `baseUrl` options.
   */
  readonly region?: XYCodeRegion;
};

export interface XYCodeAuthLoginResult {
  readonly providerName: string;
  readonly ok: true;
  readonly defaultModel: string;
  readonly defaultThinking: boolean;
  readonly configPath?: string | undefined;
}

export interface XYCodeAuthLogoutResult {
  readonly providerName: string;
  readonly ok: true;
}

export interface XYCodeAuthWorkspaceSwitchResult {
  readonly providerName: string;
  readonly ok: true;
  readonly target: WorkspaceTarget;
  readonly defaultModel?: string;
  readonly defaultThinking?: boolean;
  readonly configPath?: string;
  readonly profile?: ManagedAccountProfile;
  readonly warning?: string;
}

export type XYCodeAuthIdentityChange =
  | { readonly providerName: string; readonly kind: 'authenticated' }
  | { readonly providerName: string; readonly kind: 'logged_out' };

export type XYCodeAuthConfigStore = Pick<
  ManagedXYCodeConfigAdapter<ManagedXYCodeConfigShape>,
  'read' | 'write'
>;

export interface XYCodeAuthFacadeOptions {
  readonly homeDir: string;
  readonly configPath: string;
  readonly configStore?: XYCodeAuthConfigStore;
  readonly identity?: XYCodeHostIdentity | undefined;
  readonly onConfigUpdated?: ((config: XYCodeConfig) => void) | undefined;
  readonly onRefresh?: ((outcome: OAuthRefreshOutcome) => void) | undefined;
  readonly onIdentityChanged?: ((change: XYCodeAuthIdentityChange) => void) | undefined;
  readonly telemetry?: TelemetryClient;
}

type SDKManagedConfig = XYCodeConfig & ManagedXYCodeConfigShape;

const LOGOUT_TELEMETRY_FLUSH_TIMEOUT_MS = 1_500;

export class XYCodeAuthFacade {
  private readonly toolkit: XYCodeOAuthToolkit<ManagedXYCodeConfigShape>;

  constructor(private readonly options: XYCodeAuthFacadeOptions) {
    const store: XYCodeAuthConfigStore = options.configStore ?? {
      read: () => readConfigFileForUpdate(options.configPath) as SDKManagedConfig,
      write: async (config) => {
        await writeConfigFile(options.configPath, config as SDKManagedConfig);
      },
    };
    this.toolkit = new XYCodeOAuthToolkit<ManagedXYCodeConfigShape>({
      homeDir: options.homeDir,
      identity: options.identity,
      onRefresh: options.onRefresh,
      configAdapter: {
        configPath: options.configPath,
        read: () => store.read(),
        write: (config) => store.write(config),
        apply: applyManagedXYCodeConfig,
        remove: applyManagedXYCodeLogoutConfig,
      },
    });
  }

  async status(providerName?: string): Promise<AuthStatus> {
    return this.toolkit.status(providerName, this.resolveRuntimeManagedAuth(providerName).oauthRef);
  }

  async login(
    providerName: string | undefined = XY_CODE_PROVIDER_NAME,
    options: XYCodeAuthLoginOptions = {},
  ): Promise<XYCodeAuthLoginResult> {
    const { region, ...loginOptions } = options;
    const regionHosts = region === undefined ? undefined : xyCodeRegionLoginHosts(region);
    const auth = this.resolveManagedAuth(providerName);
    const loginAuth = resolveXYCodeLoginAuth({
      configuredBaseUrl: auth.baseUrl,
      configuredOAuthRef: auth.oauthRef,
      requestedBaseUrl: loginOptions.baseUrl ?? regionHosts?.baseUrl,
      requestedOAuthHost: loginOptions.oauthHost ?? regionHosts?.oauthHost,
    });
    const startedAt = Date.now();
    let deviceFlowStarted = false;
    const onDeviceCode = loginOptions.onDeviceCode;
    let result: Awaited<ReturnType<typeof this.toolkit.login>>;
    try {
      result = await this.toolkit.login(providerName, {
        ...loginOptions,
        baseUrl: loginAuth.baseUrl,
        oauthHost: loginAuth.oauthHost,
        oauthRef: loginOptions.oauthRef ?? loginAuth.oauthRef,
        provisionConfig: true,
        onDeviceCode: async (auth: DeviceAuthorization) => {
          deviceFlowStarted = true;
          await onDeviceCode?.(auth);
        },
        onTokenGranted: () => {
          this.options.onIdentityChanged?.({
            providerName,
            kind: 'logged_out',
          });
        },
      });
    } catch (error) {
      const cancelled =
        loginOptions.signal?.aborted === true ||
        (error instanceof OAuthError && error.message.toLowerCase().includes('aborted'));
      const expired =
        error instanceof DeviceCodeExpiredError || error instanceof DeviceCodeTimeoutError;
      const failure = describeManagedOAuthFailure(error);
      this.options.telemetry?.track('oauth_login_finished', {
        provider: providerName ?? XY_CODE_PROVIDER_NAME,
        status: cancelled ? 'cancelled' : expired ? 'expired' : 'denied',
        duration_ms: Date.now() - startedAt,
        already_logged_in: false,
        ...(cancelled
          ? {}
          : {
              error_type:
                failure.errorCode ?? (error instanceof Error ? error.name : 'unknown'),
            }),
      });
      throw error;
    }
    this.options.telemetry?.track('oauth_login_finished', {
      provider: result.providerName,
      status: 'authenticated',
      duration_ms: Date.now() - startedAt,
      already_logged_in: !deviceFlowStarted,
    });
    if (result.provision === undefined) {
      throw new Error('XYCode auth login did not provision model config.');
    }
    this.notifyConfigUpdated();
    this.options.onIdentityChanged?.({
      providerName: result.providerName,
      kind: 'authenticated',
    });
    return {
      providerName: result.providerName,
      ok: true,
      defaultModel: result.provision.defaultModel,
      defaultThinking: result.provision.defaultThinking,
      configPath: result.provision.configPath,
    };
  }

  async logout(
    providerName?: string,
    options?: { readonly reason?: 'revoked' },
  ): Promise<XYCodeAuthLogoutResult> {
    const oauthRef = this.resolveRuntimeManagedAuth(providerName).oauthRef;
    const telemetry = this.options.telemetry;
    if (
      telemetry !== undefined &&
      (await this.toolkit.getCachedAccessToken(providerName, oauthRef)) !== undefined
    ) {
      telemetry.track('logout', {
        provider: providerName ?? XY_CODE_PROVIDER_NAME,
        trigger: options?.reason === 'revoked' ? 'revoked' : 'user',
      });
      if (telemetry.flush !== undefined) {
        const deadline = timeoutOutcome(LOGOUT_TELEMETRY_FLUSH_TIMEOUT_MS, undefined);
        try {
          await Promise.race([telemetry.flush(), deadline]);
        } catch {} finally {
          deadline.clear();
        }
      }
    }
    const result = await this.toolkit.logout(providerName, oauthRef);
    this.notifyConfigUpdated();
    this.options.onIdentityChanged?.({
      providerName: result.providerName,
      kind: 'logged_out',
    });
    return {
      providerName: result.providerName,
      ok: result.ok,
    };
  }

  async getManagedUsage(providerName?: string): Promise<AuthManagedUsageResult> {
    const auth = this.resolveRuntimeManagedAuth(providerName);
    return this.toolkit.getManagedUsage(providerName, {
      oauthRef: auth.oauthRef,
      baseUrl: auth.baseUrl,
    });
  }

  async getManagedUserInfo(providerName?: string): Promise<AuthManagedUserInfoResult> {
    const auth = this.resolveRuntimeManagedAuth(providerName);
    return this.toolkit.getManagedUserInfo(providerName, {
      oauthRef: auth.oauthRef,
      baseUrl: auth.baseUrl,
    });
  }

  async listWorkspaces(providerName?: string): Promise<ManagedWorkspacesResult> {
    const auth = this.resolveRuntimeManagedAuth(providerName);
    return this.toolkit.listWorkspaces(providerName, {
      oauthRef: auth.oauthRef,
      ...(auth.baseUrl !== undefined ? { baseUrl: auth.baseUrl } : {}),
    });
  }

  async getAccountProfile(providerName?: string): Promise<ManagedAccountProfileResult> {
    const auth = this.resolveRuntimeManagedAuth(providerName);
    return this.toolkit.getAccountProfile(providerName, {
      oauthRef: auth.oauthRef,
      ...(auth.baseUrl !== undefined ? { baseUrl: auth.baseUrl } : {}),
    });
  }

  async switchWorkspace(
    target: WorkspaceTarget,
    providerName: string | undefined = XY_CODE_PROVIDER_NAME,
  ): Promise<XYCodeAuthWorkspaceSwitchResult> {
    const startedAt = Date.now();
    const auth = this.resolveRuntimeManagedAuth(providerName);
    let result: Awaited<ReturnType<typeof this.toolkit.switchWorkspace>>;
    try {
      result = await this.toolkit.switchWorkspace(target, providerName, {
        oauthRef: auth.oauthRef,
        ...(auth.baseUrl !== undefined ? { baseUrl: auth.baseUrl } : {}),
        ...(auth.oauthRef.oauthHost !== undefined ? { oauthHost: auth.oauthRef.oauthHost } : {}),
        provisionConfig: true,
      });
    } catch (error) {
      const failure = describeManagedOAuthFailure(error);
      this.options.telemetry?.track('oauth_workspace_switch_finished', {
        provider: providerName ?? XY_CODE_PROVIDER_NAME,
        target_type: target.kind,
        business_id: target.kind === 'business' ? target.businessId : '',
        outcome: 'error',
        duration_ms: Date.now() - startedAt,
        error_type: failure.errorCode ?? (error instanceof Error ? error.name : 'unknown'),
      });
      throw error;
    }
    this.options.telemetry?.track('oauth_workspace_switch_finished', {
      provider: result.providerName,
      target_type: target.kind,
      business_id: target.kind === 'business' ? target.businessId : '',
      outcome: 'ok',
      duration_ms: Date.now() - startedAt,
    });
    if (result.provision !== undefined) {
      this.notifyConfigUpdated();
    }
    this.options.onIdentityChanged?.({
      providerName: result.providerName,
      kind: 'authenticated',
    });
    return {
      providerName: result.providerName,
      ok: true,
      target: result.target,
      ...(result.provision !== undefined
        ? {
            defaultModel: result.provision.defaultModel,
            defaultThinking: result.provision.defaultThinking,
            ...(result.provision.configPath !== undefined
              ? { configPath: result.provision.configPath }
              : {}),
          }
        : {}),
      ...(result.profile !== undefined ? { profile: result.profile } : {}),
      ...(result.warning !== undefined ? { warning: result.warning } : {}),
    };
  }

  async getCachedAccessToken(
    providerName?: string,
    oauthRef?: OAuthRef,
  ): Promise<string | undefined> {
    return this.toolkit.getCachedAccessToken(
      providerName,
      this.runtimeOAuthRef(providerName, oauthRef),
    );
  }

  readonly resolveOAuthTokenProvider = (
    providerName: string,
    oauthRef?: OAuthRef,
  ): BearerTokenProvider => {
    const provider = this.toolkit.tokenProvider(
      providerName,
      this.runtimeOAuthRef(providerName, oauthRef),
    );
    return {
      getAccessToken: async (options) => {
        try {
          return await provider.getAccessToken(options);
        } catch (error) {
          throw mapOAuthTokenError(error, providerName) ?? error;
        }
      },
      ...(provider.isNonRecoverableErrorCode !== undefined
        ? { isNonRecoverableErrorCode: (code: string) => provider.isNonRecoverableErrorCode?.(code) === true }
        : {}),
    };
  };

  private notifyConfigUpdated(): void {
    const onConfigUpdated = this.options.onConfigUpdated;
    if (onConfigUpdated !== undefined) onConfigUpdated(readConfigFile(this.options.configPath));
  }

  private resolveManagedAuth(providerName?: string): {
    readonly oauthRef?: OAuthRef | undefined;
    readonly baseUrl?: string | undefined;
  } {
    const name = providerName ?? XY_CODE_PROVIDER_NAME;
    const config = loadRuntimeConfigSafe(this.options.configPath).config;
    const provider = config.providers[name];
    return {
      oauthRef: provider?.oauth,
      baseUrl: provider?.baseUrl,
    };
  }

  private resolveRuntimeManagedAuth(providerName?: string): {
    readonly oauthRef: OAuthRef;
    readonly baseUrl?: string | undefined;
  } {
    const auth = this.resolveManagedAuth(providerName);
    return resolveXYCodeRuntimeAuth({
      configuredBaseUrl: auth.baseUrl,
      configuredOAuthRef: auth.oauthRef,
    });
  }

  private runtimeOAuthRef(
    providerName: string | undefined,
    oauthRef?: OAuthRef,
  ): OAuthRef | undefined {
    if ((providerName ?? XY_CODE_PROVIDER_NAME) !== XY_CODE_PROVIDER_NAME) return oauthRef;
    const auth = this.resolveManagedAuth(providerName);
    return resolveXYCodeRuntimeAuth({
      configuredBaseUrl: auth.baseUrl,
      configuredOAuthRef: oauthRef ?? auth.oauthRef,
    }).oauthRef;
  }
}

import { homedir } from 'node:os';
import { join } from 'node:path';

import {
  BUSINESS_MEMBERSHIP_REVOKED_MESSAGE,
  BUSINESS_WORKSPACE_DISABLED_ERROR_CODE,
  BUSINESS_WORKSPACE_DISABLED_MESSAGE,
  BusinessMembershipRevokedError,
  describeManagedOAuthFailure,
  isBusinessMembershipRevokedCode,
} from './business-membership';
import { XY_CODE_FLOW_CONFIG } from './constants';
import { OAuthUnauthorizedError, OAuthWorkspaceSwitchError } from './errors';
import {
  assertXYCodeHostIdentity,
  createXYCodeDefaultHeaders,
  type XYCodeHostIdentity,
} from './identity';
import {
  XY_CODE_OAUTH_KEY,
  XY_CODE_PROVIDER_NAME,
  ManagedXYCodeModelsAuthError,
  provisionManagedXYCodeConfig,
  resolveXYCodeOAuthKey,
  type ManagedXYCodeProvisionResult,
  type ManagedXYCodeConfigAdapter,
} from './managed-xy-code';
import {
  fetchManagedUserInfo,
  xyCodeUserInfoUrl,
  type ManagedUserInfoResult,
} from './managed-userinfo';
import {
  fetchManagedUsage,
  xyCodeUsageUrl,
  type FetchManagedUsageError,
  type ManagedQuota,
} from './managed-usage';
import {
  fetchManagedAccountProfile,
  fetchManagedWorkspaces,
  xyCodeWorkspacesUrl,
  type ManagedAccountProfile,
  type ManagedAccountProfileResult,
  type ManagedWorkspacesResult,
  type WorkspaceTarget,
} from './managed-workspaces';
import { OAuthManager, type LoginOptions, type OAuthManagerOptions } from './oauth-manager';
import { FileTokenStorage, type TokenStorage } from './storage';
import type { OAuthFlowConfig } from './types';

export interface BearerTokenProvider {
  getAccessToken(options?: { readonly force?: boolean | undefined }): Promise<string>;
  readonly isNonRecoverableErrorCode?: (code: string) => boolean;
}

export interface AuthProviderStatus {
  readonly providerName: string;
  readonly hasToken: boolean;
}

export interface AuthStatus {
  readonly providers: readonly AuthProviderStatus[];
}

export interface XYCodeOAuthToolkitOptions<TConfig = unknown> {
  readonly identity?: XYCodeHostIdentity | undefined;
  readonly homeDir?: string | undefined;
  readonly credentialsDir?: string | undefined;
  readonly storage?: TokenStorage | undefined;
  readonly flowConfig?: OAuthFlowConfig | undefined;
  readonly configAdapter?: ManagedXYCodeConfigAdapter<TConfig> | undefined;
  readonly fetchImpl?: typeof fetch | undefined;
  readonly now?: OAuthManagerOptions['now'];
  readonly sleep?: OAuthManagerOptions['sleep'];
  readonly deviceCodeTimeoutMs?: number | undefined;
  readonly refreshThreshold?: OAuthManagerOptions['refreshThreshold'];
  readonly onRefresh?: OAuthManagerOptions['onRefresh'];
}

export interface XYCodeOAuthLoginOptions extends LoginOptions {
  readonly provisionConfig?: boolean | undefined;
  readonly baseUrl?: string | undefined;
  readonly oauthRef?: XYCodeOAuthTokenRef | undefined;
  readonly oauthHost?: string | undefined;
  readonly onTokenGranted?: () => void;
}

export interface XYCodeOAuthTokenRef {
  readonly key?: string | undefined;
  readonly oauthHost?: string | undefined;
}

export interface XYCodeOAuthLoginResult {
  readonly providerName: string;
  readonly ok: true;
  readonly provision?: ManagedXYCodeProvisionResult | undefined;
}

export interface XYCodeOAuthLogoutResult {
  readonly providerName: string;
  readonly ok: true;
}

export type AuthManagedUsageResult =
  | {
      readonly kind: 'ok';
      readonly quota: ManagedQuota;
    }
  | FetchManagedUsageError;

export type AuthManagedUserInfoResult = ManagedUserInfoResult;

export interface XYCodeOAuthWorkspaceOptions {
  readonly oauthRef?: XYCodeOAuthTokenRef;
  readonly baseUrl?: string;
  readonly oauthHost?: string;
  readonly provisionConfig?: boolean;
}

export interface XYCodeOAuthWorkspaceSwitchResult {
  readonly providerName: string;
  readonly ok: true;
  readonly target: WorkspaceTarget;
  readonly provision?: ManagedXYCodeProvisionResult;
  readonly profile?: ManagedAccountProfile;
  readonly warning?: string;
}

export class XYCodeOAuthToolkit<TConfig = unknown> {
  private readonly homeDir: string;
  private readonly identity: XYCodeHostIdentity | undefined;
  private readonly storage: TokenStorage;
  private readonly flowConfig: OAuthFlowConfig;
  private readonly configAdapter: ManagedXYCodeConfigAdapter<TConfig> | undefined;
  private readonly fetchImpl: typeof fetch | undefined;
  private readonly managerOptions: Pick<
    OAuthManagerOptions,
    'now' | 'sleep' | 'deviceCodeTimeoutMs' | 'refreshThreshold' | 'onRefresh'
  >;
  private readonly managers = new Map<string, OAuthManager>();
  private readonly mutationQueues = new Map<string, Promise<unknown>>();
  private _identityHeaders: Record<string, string> | undefined;

  constructor(options: XYCodeOAuthToolkitOptions<TConfig>) {
    this.identity =
      options.identity === undefined ? undefined : assertXYCodeHostIdentity(options.identity);
    this.homeDir = options.homeDir ?? defaultXYCodeHome();
    const credentialsDir = options.credentialsDir ?? join(this.homeDir, 'credentials');
    this.storage = options.storage ?? new FileTokenStorage(credentialsDir);
    this.flowConfig = options.flowConfig ?? XY_CODE_FLOW_CONFIG;
    this.configAdapter = options.configAdapter;
    this.fetchImpl = options.fetchImpl;
    this.managerOptions = {
      now: options.now,
      sleep: options.sleep,
      deviceCodeTimeoutMs: options.deviceCodeTimeoutMs,
      refreshThreshold: options.refreshThreshold,
      onRefresh: options.onRefresh,
    };
  }

  async status(
    providerName?: string,
    oauthRef?: XYCodeOAuthTokenRef,
  ): Promise<AuthStatus> {
    const name = providerName ?? XY_CODE_PROVIDER_NAME;
    const oauthHost = this.oauthHostFor(oauthRef);
    const oauthKey = oauthRef?.key ?? this.defaultOAuthKey(undefined, oauthHost);
    return {
      providers: [
        {
          providerName: name,
          hasToken: await this.managerFor(name, oauthKey, oauthHost).hasToken(),
        },
      ],
    };
  }

  async login(
    providerName?: string,
    options: XYCodeOAuthLoginOptions = {},
  ): Promise<XYCodeOAuthLoginResult> {
    const name = providerName ?? XY_CODE_PROVIDER_NAME;
    const oauthHost = this.oauthHostFor(options.oauthRef, options.oauthHost);
    const oauthKey = options.oauthRef?.key ?? this.defaultOAuthKey(options.baseUrl, oauthHost);
    const manager = this.managerFor(name, oauthKey, oauthHost);
    const hadToken = await manager.hasToken();
    let usedDeviceLogin = false;
    const loginWithDevice = async (): Promise<string> => {
      usedDeviceLogin = true;
      return (
        await manager.login({
          signal: options.signal,
          onDeviceCode: options.onDeviceCode,
        })
      ).accessToken;
    };
    let accessToken: string;
    if (hadToken) {
      try {
        accessToken = await manager.ensureFresh();
      } catch (error) {
        if (!(error instanceof OAuthUnauthorizedError)) throw error;
        accessToken = await loginWithDevice();
      }
    } else {
      accessToken = await loginWithDevice();
    }
    options.onTokenGranted?.();

    const shouldProvision = options.provisionConfig ?? this.configAdapter !== undefined;
    const configAdapter = this.configAdapter;
    let provision: ManagedXYCodeProvisionResult | undefined;
    if (shouldProvision && configAdapter !== undefined) {
      const provisionWithToken = (token: string): Promise<ManagedXYCodeProvisionResult> =>
        provisionManagedXYCodeConfig({
          accessToken: token,
          adapter: configAdapter,
          baseUrl: options.baseUrl,
          oauthKey,
          oauthHost,
          preserveDefaultModel: hadToken,
          fetchImpl: this.fetchImpl,
          headers: this.identityHeaders(),
        });
      try {
        provision = await provisionWithToken(accessToken);
      } catch (error) {
        if (!(error instanceof OAuthUnauthorizedError) || !hadToken || usedDeviceLogin) {
          throw error;
        }
        if (
          error instanceof ManagedXYCodeModelsAuthError &&
          isBusinessMembershipRevokedCode(error.errorCode)
        ) {
          provision = await provisionWithToken(await loginWithDevice());
        } else {
          let retryToken: string;
          try {
            retryToken = await manager.ensureFresh({ force: true });
          } catch (refreshError) {
            if (!(refreshError instanceof OAuthUnauthorizedError)) throw refreshError;
            retryToken = await loginWithDevice();
          }
          try {
            provision = await provisionWithToken(retryToken);
          } catch (retryError) {
            if (!(retryError instanceof OAuthUnauthorizedError) || usedDeviceLogin) {
              throw retryError;
            }
            provision = await provisionWithToken(await loginWithDevice());
          }
        }
      }
    }

    return { providerName: name, ok: true, provision };
  }

  async logout(
    providerName?: string,
    oauthRef?: XYCodeOAuthTokenRef,
  ): Promise<XYCodeOAuthLogoutResult> {
    const name = providerName ?? XY_CODE_PROVIDER_NAME;
    const oauthHost = this.oauthHostFor(oauthRef);
    const oauthKey = oauthRef?.key ?? this.defaultOAuthKey(undefined, oauthHost);
    return this.enqueueMutation(this.mutationKeyFor(name, oauthKey, oauthHost), async () => {
      await this.managerFor(name, oauthKey, oauthHost).logout();
      if (this.configAdapter?.remove !== undefined && name === XY_CODE_PROVIDER_NAME) {
        const config = await this.configAdapter.read();
        this.configAdapter.remove(config);
        await this.configAdapter.write(config);
      }
      return { providerName: name, ok: true };
    });
  }

  async ensureFresh(
    providerName?: string,
    options: {
      readonly force?: boolean | undefined;
      readonly oauthRef?: XYCodeOAuthTokenRef | undefined;
    } = {},
  ): Promise<string> {
    const name = providerName ?? XY_CODE_PROVIDER_NAME;
    const oauthHost = this.oauthHostFor(options.oauthRef);
    const oauthKey = options.oauthRef?.key ?? this.defaultOAuthKey(undefined, oauthHost);
    return this.managerFor(name, oauthKey, oauthHost).ensureFresh(options);
  }

  async getCachedAccessToken(
    providerName?: string,
    oauthRef?: XYCodeOAuthTokenRef,
  ): Promise<string | undefined> {
    const name = providerName ?? XY_CODE_PROVIDER_NAME;
    const oauthHost = this.oauthHostFor(oauthRef);
    const oauthKey = oauthRef?.key ?? this.defaultOAuthKey(undefined, oauthHost);
    return this.managerFor(name, oauthKey, oauthHost).getCachedAccessToken();
  }

  tokenProvider(
    providerName?: string,
    oauthRef?: XYCodeOAuthTokenRef,
  ): BearerTokenProvider {
    const name = providerName ?? XY_CODE_PROVIDER_NAME;
    const oauthHost = this.oauthHostFor(oauthRef);
    const oauthKey = oauthRef?.key ?? this.defaultOAuthKey(undefined, oauthHost);
    return {
      getAccessToken: (options) => this.managerFor(name, oauthKey, oauthHost).ensureFresh(options),
      isNonRecoverableErrorCode: isBusinessMembershipRevokedCode,
    };
  }

  async listWorkspaces(
    providerName?: string,
    options: XYCodeOAuthWorkspaceOptions = {},
  ): Promise<ManagedWorkspacesResult> {
    return this.withManagedAccessToken(providerName, options, (accessToken) =>
      fetchManagedWorkspaces(
        managedWorkspacesUrl(options.baseUrl),
        accessToken,
        this.managedRequestInit(),
      ),
    );
  }

  async getAccountProfile(
    providerName?: string,
    options: XYCodeOAuthWorkspaceOptions = {},
  ): Promise<ManagedAccountProfileResult> {
    return this.withManagedAccessToken(providerName, options, (accessToken) =>
      fetchManagedAccountProfile({
        userInfoUrl: managedUserInfoUrl(options.baseUrl),
        workspacesUrl: managedWorkspacesUrl(options.baseUrl),
        accessToken,
        ...this.managedRequestInit(),
      }),
    );
  }

  async switchWorkspace(
    target: WorkspaceTarget,
    providerName?: string,
    options: XYCodeOAuthWorkspaceOptions = {},
  ): Promise<XYCodeOAuthWorkspaceSwitchResult> {
    const name = providerName ?? XY_CODE_PROVIDER_NAME;
    const oauthHost = this.oauthHostFor(options.oauthRef, options.oauthHost);
    const oauthKey = options.oauthRef?.key ?? this.defaultOAuthKey(options.baseUrl, oauthHost);
    return this.enqueueMutation(this.mutationKeyFor(name, oauthKey, oauthHost), async () => {
      const manager = this.managerFor(name, oauthKey, oauthHost);
      const warnings: string[] = [];
      let switchedAccessToken: string;
      try {
        const switched = await manager.switchWorkspace(target);
        switchedAccessToken = switched.accessToken;
      } catch (error) {
        if (
          error instanceof OAuthWorkspaceSwitchError &&
          error.committed &&
          error.token !== undefined
        ) {
          switchedAccessToken = error.token.accessToken;
          warnings.push(error.message);
        } else if (
          error instanceof OAuthWorkspaceSwitchError &&
          !error.committed &&
          error.oauthError === 'invalid_grant'
        ) {
          throw await this.classifyInvalidGrantSwitchError(error, target, manager, options);
        } else {
          throw error;
        }
      }

      const isActiveSwitchToken = async (): Promise<boolean> =>
        (await manager.getCachedAccessToken()) === switchedAccessToken;

      if (!(await isActiveSwitchToken())) {
        if (!(await manager.hasToken())) {
          throw new OAuthUnauthorizedError(
            `No token for "${name}". Run /login to authenticate.`,
          );
        }
        return { providerName: name, ok: true, target };
      }

      const shouldProvision = options.provisionConfig ?? this.configAdapter !== undefined;
      const configAdapter = this.configAdapter;
      let provision: ManagedXYCodeProvisionResult | undefined;
      if (shouldProvision && configAdapter !== undefined) {
        let supersededDuringProvision = false;
        const guardedAdapter: ManagedXYCodeConfigAdapter<TConfig> = {
          ...configAdapter,
          write: async (nextConfig) => {
            if (!(await isActiveSwitchToken())) {
              supersededDuringProvision = true;
              return;
            }
            await configAdapter.write(nextConfig);
          },
        };
        try {
          provision = await provisionManagedXYCodeConfig({
            accessToken: switchedAccessToken,
            adapter: guardedAdapter,
            baseUrl: options.baseUrl,
            oauthKey,
            oauthHost,
            preserveDefaultModel: true,
            fetchImpl: this.fetchImpl,
            headers: this.identityHeaders(),
          });
        } catch (error) {
          warnings.push(
            `Failed to refresh model config: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
        if (supersededDuringProvision || !(await isActiveSwitchToken())) {
          if (!(await manager.hasToken())) {
            throw new OAuthUnauthorizedError(
              `No token for "${name}". Run /login to authenticate.`,
            );
          }
          return { providerName: name, ok: true, target };
        }
      }

      const profileRes = await fetchManagedAccountProfile({
        userInfoUrl: managedUserInfoUrl(options.baseUrl),
        workspacesUrl: managedWorkspacesUrl(options.baseUrl),
        accessToken: switchedAccessToken,
        ...this.managedRequestInit(),
      });
      if (!(await isActiveSwitchToken())) {
        if (!(await manager.hasToken())) {
          throw new OAuthUnauthorizedError(
            `No token for "${name}". Run /login to authenticate.`,
          );
        }
        return { providerName: name, ok: true, target };
      }
      const profile = profileRes.kind === 'ok' ? profileRes.profile : undefined;
      if (profileRes.kind === 'error') {
        warnings.push(profileRes.message);
      }

      const warning = warnings.length > 0 ? warnings.join(' ') : undefined;
      return {
        providerName: name,
        ok: true,
        target,
        ...(provision !== undefined ? { provision } : {}),
        ...(profile !== undefined ? { profile } : {}),
        ...(warning !== undefined ? { warning } : {}),
      };
    });
  }

  async getManagedUsage(
    providerName?: string,
    options: {
      readonly oauthRef?: XYCodeOAuthTokenRef | undefined;
      readonly baseUrl?: string | undefined;
    } = {},
  ): Promise<AuthManagedUsageResult> {
    return this.withManagedAccessToken(providerName, options, async (accessToken) => {
      const result = await fetchManagedUsage(
        managedUsageUrl(options.baseUrl),
        accessToken,
        this.managedRequestInit(),
      );
      if (result.kind === 'error') return result;
      return { kind: 'ok', quota: result.quota };
    });
  }

  async getManagedUserInfo(
    providerName?: string,
    options: {
      readonly oauthRef?: XYCodeOAuthTokenRef | undefined;
      readonly baseUrl?: string | undefined;
    } = {},
  ): Promise<AuthManagedUserInfoResult> {
    return this.withManagedAccessToken(providerName, options, async (accessToken) => {
      const result = await fetchManagedUserInfo(
        managedUserInfoUrl(options.baseUrl),
        accessToken,
        this.managedRequestInit(),
      );
      if (result.kind === 'error') return result;
      return { kind: 'ok', userInfo: result.userInfo };
    });
  }

  managerFor(
    providerName: string,
    oauthKey = XY_CODE_OAUTH_KEY,
    oauthHost?: string,
  ): OAuthManager {
    const storageName = resolveXYCodeTokenStorageName({ providerName, oauthKey });
    const effectiveOAuthHost = oauthHost ?? this.flowConfig.oauthHost;
    const managerKey = `${storageName}\0${normalizeOAuthHost(effectiveOAuthHost)}`;
    let manager = this.managers.get(managerKey);
    if (manager !== undefined) return manager;

    const identity = this.identity;
    manager = new OAuthManager({
      config: {
        ...this.flowConfig,
        oauthHost: effectiveOAuthHost,
        name: storageName,
      },
      storage: this.storage,
      configDir: this.homeDir,
      deviceHeaders:
        identity === undefined
          ? undefined
          : () =>
              createXYCodeDefaultHeaders({
                homeDir: this.homeDir,
                ...identity,
              }),
      ...this.managerOptions,
    });
    this.managers.set(managerKey, manager);
    return manager;
  }

  private async classifyInvalidGrantSwitchError(
    error: OAuthWorkspaceSwitchError,
    target: WorkspaceTarget,
    manager: OAuthManager,
    options: XYCodeOAuthWorkspaceOptions,
  ): Promise<Error> {
    const accessToken = await manager.getCachedAccessToken();
    if (accessToken === undefined) {
      return error;
    }
    const workspacesResult = await fetchManagedWorkspaces(
      managedWorkspacesUrl(options.baseUrl),
      accessToken,
      this.managedRequestInit(),
    );
    if (workspacesResult.kind === 'error') {
      if (isBusinessMembershipRevokedCode(workspacesResult.errorCode)) {
        return new BusinessMembershipRevokedError(workspacesResult.errorCode);
      }
      return error;
    }
    if (target.kind === 'business' && workspacesResult.workspaces.length > 0) {
      const matched = workspacesResult.workspaces.find(
        (ws) => ws.kind === 'business' && ws.businessId === target.businessId,
      );
      if (matched === undefined) {
        return new OAuthWorkspaceSwitchError(BUSINESS_MEMBERSHIP_REVOKED_MESSAGE, {
          status: 401,
          oauthError: 'REASON_BUSINESS_MEMBER_REMOVED',
          committed: false,
          revokedScope: 'target',
          cause: error,
        });
      }
      if (matched.disabled) {
        return new OAuthWorkspaceSwitchError(BUSINESS_WORKSPACE_DISABLED_MESSAGE, {
          status: error.status ?? 403,
          oauthError: BUSINESS_WORKSPACE_DISABLED_ERROR_CODE,
          committed: false,
          cause: error,
        });
      }
    }
    return error;
  }

  private mutationKeyFor(providerName: string, oauthKey: string, oauthHost: string): string {
    const storageName = resolveXYCodeTokenStorageName({ providerName, oauthKey });
    return `${storageName}\0${normalizeOAuthHost(oauthHost)}`;
  }

  private enqueueMutation<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const prior = this.mutationQueues.get(key);
    const run = (prior === undefined ? fn() : prior.catch(() => undefined).then(fn)).finally(() => {
      if (this.mutationQueues.get(key) === run) {
        this.mutationQueues.delete(key);
      }
    });
    this.mutationQueues.set(key, run);
    return run;
  }

  private defaultOAuthKey(
    baseUrl?: string,
    oauthHost?: string,
  ): string {
    return resolveXYCodeOAuthKey({
      oauthHost: oauthHost ?? this.flowConfig.oauthHost,
      baseUrl,
    });
  }

  private defaultOAuthRef(
    baseUrl?: string,
    oauthHost?: string,
    oauthRef?: XYCodeOAuthTokenRef,
  ): XYCodeOAuthTokenRef {
    const resolvedHost = this.oauthHostFor(oauthRef, oauthHost);
    return {
      key: oauthRef?.key ?? this.defaultOAuthKey(baseUrl, resolvedHost),
      oauthHost: resolvedHost,
    };
  }

  private oauthHostFor(
    oauthRef?: XYCodeOAuthTokenRef,
    oauthHost?: string,
  ): string {
    return oauthRef?.oauthHost ?? oauthHost ?? this.flowConfig.oauthHost;
  }

  private managedRequestInit(): {
    readonly fetchImpl?: typeof fetch;
    readonly headers?: Readonly<Record<string, string>>;
  } {
    const headers = this.identityHeaders();
    return {
      ...(this.fetchImpl !== undefined ? { fetchImpl: this.fetchImpl } : {}),
      ...(headers !== undefined ? { headers } : {}),
    };
  }

  private async withManagedAccessToken<TResult>(
    providerName: string | undefined,
    options: XYCodeOAuthWorkspaceOptions,
    run: (accessToken: string) => Promise<TResult>,
  ): Promise<
    | TResult
    | {
        readonly kind: 'error';
        readonly status?: number;
        readonly errorCode?: string;
        readonly message: string;
      }
  > {
    const name = providerName ?? XY_CODE_PROVIDER_NAME;
    try {
      const accessToken = await this.ensureFresh(name, {
        oauthRef: this.defaultOAuthRef(options.baseUrl, options.oauthHost, options.oauthRef),
      });
      return await run(accessToken);
    } catch (error) {
      return { kind: 'error', ...describeManagedOAuthFailure(error) };
    }
  }

  private identityHeaders(): Record<string, string> | undefined {
    if (this.identity === undefined) return undefined;
    this._identityHeaders ??= createXYCodeDefaultHeaders({
      homeDir: this.homeDir,
      ...this.identity,
    });
    return this._identityHeaders;
  }
}

export function resolveXYCodeTokenStorageName(input: {
  readonly providerName?: string | undefined;
  readonly oauthKey?: string | undefined;
}): string {
  const key = input.oauthKey ?? XY_CODE_OAUTH_KEY;
  if (key === 'xy-code' || key === XY_CODE_OAUTH_KEY) return 'xy-code';

  const prefix = 'oauth/';
  if (key.startsWith(prefix) && key.slice(prefix.length).length > 0) {
    return key.slice(prefix.length);
  }

  if (!key.includes('/') && !key.startsWith('.')) return key;
  throw new Error(`Invalid XYCode OAuth token key: "${key}".`);
}

function defaultXYCodeHome(): string {
  const override = process.env['XY_CODE_HOME'];
  if (override !== undefined && override.length > 0) return override;
  return join(homedir(), '.xy-code');
}

function managedUsageUrl(baseUrl: string | undefined): string {
  if (baseUrl === undefined) return xyCodeUsageUrl();
  return `${baseUrl.replace(/\/+$/, '')}/usages`;
}

function managedUserInfoUrl(baseUrl: string | undefined): string {
  if (baseUrl === undefined) return xyCodeUserInfoUrl();
  return `${baseUrl.replace(/\/+$/, '')}/me`;
}

function managedWorkspacesUrl(baseUrl: string | undefined): string {
  if (baseUrl === undefined) return xyCodeWorkspacesUrl();
  return `${baseUrl.replace(/\/+$/, '')}/workspaces`;
}

function normalizeOAuthHost(oauthHost: string): string {
  return oauthHost.trim().replace(/\/+$/, '');
}

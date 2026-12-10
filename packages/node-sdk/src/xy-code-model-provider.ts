import {
  BUSINESS_MEMBERSHIP_REVOKED_MESSAGE,
  createXYCodeDefaultHeaders,
  isBusinessMembershipRevokedCode,
  XY_CODE_FLOW_CONFIG,
  XY_CODE_PROVIDER_NAME,
  XYCodeOAuthToolkit,
  xyCodeBaseUrl,
  parseXYCodeCustomHeaders,
  resolveXYCodeOAuthRef,
  type XYCodeHostIdentity,
  type ManagedXYCodeOAuthRef,
} from '@xy-code/xy-code-oauth';
import {
  APIStatusError,
  resolveXYCodeHome,
  UNKNOWN_CAPABILITY,
} from '@xy-code/agent-core-v2';

import { ErrorCodes, XYCodeError } from '#/errors';
import type { Logger } from '#/logging/index';
import type {
  ModelProvider,
  ProviderConfig as KosongProviderConfig,
  ProviderRequestAuth,
  ResolvedRuntimeProvider,
} from '#/model-provider';
import { mapOAuthTokenError } from '#/oauth-error';

export interface XYCodeForCodingProviderOptions extends XYCodeHostIdentity {
  readonly homeDir?: string;
  readonly model?: string;
  readonly baseUrl?: string;
  readonly promptCacheKey?: string;
  readonly defaultHeaders?: Record<string, string>;
}

export class XYCodeForCodingProvider implements ModelProvider {
  private readonly model: string;
  private readonly baseUrl: string;
  private readonly promptCacheKey: string | undefined;
  private readonly defaultHeaders: Record<string, string> | undefined;
  private readonly toolkit: XYCodeOAuthToolkit;
  private readonly homeDir: string;
  private readonly identity: XYCodeHostIdentity;
  private readonly oauthRef: ManagedXYCodeOAuthRef;

  constructor(options: XYCodeForCodingProviderOptions) {
    this.model = options.model ?? 'xycode-for-coding';
    this.baseUrl = options.baseUrl ?? xyCodeBaseUrl();
    this.promptCacheKey = options.promptCacheKey;
    this.defaultHeaders = options.defaultHeaders;
    this.homeDir = resolveXYCodeHome(options.homeDir);
    this.identity = {
      productName: options.productName,
      version: options.version,
      platform: options.platform,
      userAgentSuffix: options.userAgentSuffix,
    };
    this.oauthRef = resolveXYCodeOAuthRef({
      oauthHost: XY_CODE_FLOW_CONFIG.oauthHost,
      baseUrl: this.baseUrl,
    });
    this.toolkit = new XYCodeOAuthToolkit({
      homeDir: this.homeDir,
      identity: this.identity,
    });
  }

  get defaultModel(): string {
    return this.model;
  }

  resolveProviderConfig(model: string): ResolvedRuntimeProvider {
    if (model !== this.model) {
      throw new XYCodeError(
        ErrorCodes.CONFIG_INVALID,
        `Model "${model}" is not supported by XYCodeForCodingProvider.`,
      );
    }

    const provider: KosongProviderConfig = {
      type: 'xycode',
      model: this.model,
      baseUrl: this.baseUrl,
      generationKwargs: this.promptCacheKey
        ? { prompt_cache_key: this.promptCacheKey }
        : undefined,
      defaultHeaders: {
        ...parseXYCodeCustomHeaders(),
        ...createXYCodeDefaultHeaders({
          homeDir: this.homeDir,
          ...this.identity,
        }),
        ...this.defaultHeaders,
      },
    };

    return {
      providerName: 'xycode-for-coding',
      provider,
      modelCapabilities: UNKNOWN_CAPABILITY,
      type: 'xycode',
      protocol: undefined,
    };
  }

  resolveAuth(_model: string, _options?: { readonly log?: Logger }) {
    return async <T>(request: (auth: ProviderRequestAuth) => Promise<T>): Promise<T> => {
      let auth = await this.buildAuth(false);
      for (let refreshed = false; ; refreshed = true) {
        try {
          return await request(auth);
        } catch (error) {
          const is401 = error instanceof APIStatusError && error.statusCode === 401;
          if (!is401) throw error;
          const providerCode =
            error.providerErrorCode ?? error.details?.['providerErrorCode'] ?? error.code;
          if (isBusinessMembershipRevokedCode(providerCode)) {
            throw new XYCodeError(
              ErrorCodes.PROVIDER_AUTH_ERROR,
              BUSINESS_MEMBERSHIP_REVOKED_MESSAGE,
              {
                details: { statusCode: 401, providerErrorCode: providerCode },
                retryable: false,
                cause: error,
              },
            );
          }
          if (refreshed) {
            throw new XYCodeError(
              ErrorCodes.AUTH_LOGIN_REQUIRED,
              'OAuth token was rejected after refresh. Run /login to re-authenticate.',
              { cause: error },
            );
          }
          auth = await this.buildAuth(true);
        }
      }
    };
  }

  private async buildAuth(force: boolean): Promise<ProviderRequestAuth> {
    try {
      const apiKey = await this.toolkit.ensureFresh(XY_CODE_PROVIDER_NAME, {
        force,
        oauthRef: this.oauthRef,
      });
      return { apiKey };
    } catch (error) {
      throw mapOAuthTokenError(error, XY_CODE_PROVIDER_NAME) ?? error;
    }
  }
}

import {
  createXYCodeRegionResolver,
  XY_CODE_PROVIDER_NAME,
  type XYCodeRegion,
  type XYCodeRegionResolution,
} from '@xy-code/xy-code-oauth';

import { Disposable } from '#/_base/di/lifecycle';
import { ScopeActivation, registerScopedService } from '#/_base/di/scope';
import { IBootstrapService } from '#/app/bootstrap/bootstrap';
import { LifecycleScope } from '#/app/scopes';

import { IRegionService } from './region';
import { IProviderCatalogService } from '#/features/providerCatalog/catalog/providerCatalogService';

export function xyCodeRegionEnv(bootstrap: IBootstrapService): NodeJS.ProcessEnv {
  const env = { ...process.env };
  const oauthHost = bootstrap.getEnv('XY_CODE_OAUTH_HOST');
  const legacyOAuthHost = bootstrap.getEnv('XY_CODE_OAUTH_HOST');
  const baseUrl = bootstrap.getEnv('XY_CODE_BASE_URL');
  if (oauthHost !== undefined) env['XY_CODE_OAUTH_HOST'] = oauthHost;
  if (legacyOAuthHost !== undefined) env['XY_CODE_OAUTH_HOST'] = legacyOAuthHost;
  if (oauthHost === undefined && legacyOAuthHost !== undefined) {
    delete env['XY_CODE_OAUTH_HOST'];
  }
  if (baseUrl !== undefined) env['XY_CODE_BASE_URL'] = baseUrl;
  return env;
}

export class RegionService extends Disposable implements IRegionService {
  declare readonly _serviceBrand: undefined;

  private readonly resolver: ReturnType<typeof createXYCodeRegionResolver>;
  private providerHydrated = false;

  constructor(
    @IProviderCatalogService private readonly providers: IProviderCatalogService,
    @IBootstrapService bootstrap: IBootstrapService,
  ) {
    super();
    this.resolver = createXYCodeRegionResolver({
      homeDir: bootstrap.homeDir,
      env: xyCodeRegionEnv(bootstrap),
      readMarker:
        (bootstrap.getEnv('XY_CODE_REGION_MARKER') ??
          process.env['XY_CODE_REGION_MARKER']) !== 'off',
      readAuth: () => {
        if (!this.providerHydrated) return { status: 'unreadable' };
        const ref = this.providers.getProviderConfig(XY_CODE_PROVIDER_NAME)?.oauth;
        return ref === undefined ? { status: 'logged-out' } : { status: 'logged-in', ref };
      },
    });
    void this.providers.ready.then(
      () => {
        this.providerHydrated = true;
      },
      () => {
        this.providerHydrated = false;
      },
    );
  }

  current(): XYCodeRegionResolution {
    return this.resolver.current();
  }

  async getRegionAsync(): Promise<XYCodeRegion> {
    await this.providers.ready.catch(() => undefined);
    return this.resolver.current().region;
  }
}

registerScopedService(
  LifecycleScope.App,
  IRegionService,
  RegionService,
  ScopeActivation.OnScopeCreated,
  'region',
);

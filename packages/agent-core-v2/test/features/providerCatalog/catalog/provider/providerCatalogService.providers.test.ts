import { describe, expect, it } from 'vitest';

import {
  ProvidersSectionSchema,
  providersFromToml,
  providersToToml,
} from '#/features/providerCatalog/config/configSection';
import { type ProviderConfig } from '#/features/providerCatalog/catalog/provider/provider';
import { ProviderCatalogService } from '#/features/providerCatalog/catalog/providerCatalogService';

describe('ProviderTypeSchema (free-form vendor identity)', () => {
  it('parses unregistered vendor names — resolve-time validation, not parse-time', () => {
    const parsed = ProvidersSectionSchema.parse({
      'my-vendor': { type: 'a-vendor-registered-elsewhere', baseUrl: 'https://example.com/v1' },
    });
    expect(parsed['my-vendor']?.type).toBe('a-vendor-registered-elsewhere');
  });
});

describe('providers TOML transforms', () => {
  it('converts snake_case entries to camelCase and back', () => {
    const from = providersFromToml({
      'my-provider': {
        type: 'xycode',
        base_url: 'https://api.thirdPartyProvider.ai/v1',
        custom_headers: { 'x-a': 'b' },
        default_model: 'xycode-k2',
        oauth: { storage: 'file', key: 'k', oauth_host: 'example.com' },
      },
    }) as Record<string, Record<string, unknown>>;
    expect(from['my-provider']).toEqual({
      type: 'xycode',
      baseUrl: 'https://api.thirdPartyProvider.ai/v1',
      customHeaders: { 'x-a': 'b' },
      defaultModel: 'xycode-k2',
      oauth: { storage: 'file', key: 'k', oauthHost: 'example.com' },
    });

    const back = providersToToml(from, undefined) as Record<string, Record<string, unknown>>;
    expect(back['my-provider']).toEqual({
      type: 'xycode',
      base_url: 'https://api.thirdPartyProvider.ai/v1',
      custom_headers: { 'x-a': 'b' },
      default_model: 'xycode-k2',
      oauth: { storage: 'file', key: 'k', oauth_host: 'example.com' },
    });
  });

  it('round-trips api_key_env between TOML and camelCase', () => {
    const from = providersFromToml({
      acme: { type: 'openai', api_key_env: 'ACME_API_KEY' },
    }) as Record<string, Record<string, unknown>>;
    expect(from['acme']).toEqual({ type: 'openai', apiKeyEnv: 'ACME_API_KEY' });

    const parsed = ProvidersSectionSchema.parse(from);
    expect(parsed['acme']?.apiKeyEnv).toBe('ACME_API_KEY');

    const back = providersToToml(from, undefined) as Record<string, Record<string, unknown>>;
    expect(back['acme']).toEqual({ type: 'openai', api_key_env: 'ACME_API_KEY' });
  });

  it('drops a stale api_key_env and oauth when the provider is replaced with an inline api_key', () => {
    const raw = {
      acme: {
        type: 'openai',
        api_key_env: 'ACME_API_KEY',
        oauth: { storage: 'file', key: 'oauth/acme' },
      },
    };
    const next = providersToToml(
      { acme: { type: 'openai', apiKey: 'sk-new' } },
      raw,
    ) as Record<string, Record<string, unknown>>;
    expect(next['acme']).toEqual({ type: 'openai', api_key: 'sk-new' });
  });
});

describe('ProviderCatalogService', () => {
  function createService(providers: Readonly<Record<string, ProviderConfig>> = {}): ProviderCatalogService {
    const service = new ProviderCatalogService();
    service.loadProviderConfigs({ ...providers }, undefined);
    service.loadModelRecords({}, undefined);
    return service;
  }

  it('resolves ready on the first loadAll and gates mutations on it', async () => {
    const service = new ProviderCatalogService();
    let ready = false;
    void service.ready.then(() => {
      ready = true;
    });
    await Promise.resolve();
    expect(ready).toBe(false);

    service.loadProviderConfigs({ thirdPartyProvider: { type: 'xycode' } }, 'thirdPartyProvider');
    await Promise.resolve();
    expect(ready).toBe(false);
    service.loadModelRecords({}, undefined);
    await service.ready;
    expect(ready).toBe(true);
    expect(service.getProviderConfig('thirdPartyProvider')).toEqual({ type: 'xycode' });
    expect(service.getDefaultProviderId()).toBe('thirdPartyProvider');
  });

  it('supports CRUD and diffs state changes into onDidChangeProviders', async () => {
    const service = createService();
    const events: Array<{
      added: readonly string[];
      removed: readonly string[];
      changed: readonly string[];
    }> = [];
    service.onDidChangeProviders((e) =>
      events.push({ added: e.added, removed: e.removed, changed: e.changed }),
    );

    const thirdPartyProvider: ProviderConfig = { type: 'xycode', baseUrl: 'https://api.thirdPartyProvider.ai/v1' };
    await service.setProviderConfig('thirdPartyProvider', thirdPartyProvider);
    expect(service.getProviderConfig('thirdPartyProvider')).toEqual(thirdPartyProvider);
    expect(service.listProviderConfigs()).toEqual({ thirdPartyProvider });
    expect(events).toEqual([{ added: ['thirdPartyProvider'], removed: [], changed: [] }]);

    const updated: ProviderConfig = { ...thirdPartyProvider, apiKey: 'sk-1' };
    await service.setProviderConfig('thirdPartyProvider', updated);
    expect(events.at(-1)).toEqual({ added: [], removed: [], changed: ['thirdPartyProvider'] });

    await service.setProviderConfig('thirdPartyProvider', updated);
    expect(events).toHaveLength(2);

    await service.deleteProviderConfig('thirdPartyProvider');
    expect(service.getProviderConfig('thirdPartyProvider')).toBeUndefined();
    expect(events.at(-1)).toEqual({ added: [], removed: ['thirdPartyProvider'], changed: [] });
  });

  it('loadAll fires only for real diffs on re-sync', async () => {
    const service = createService({ thirdPartyProvider: { type: 'xycode' } });
    const events: unknown[] = [];
    service.onDidChangeProviders((e) =>
      events.push({ added: e.added, removed: e.removed, changed: e.changed }),
    );

    service.loadProviderConfigs({ thirdPartyProvider: { type: 'xycode' } }, undefined);
    expect(events).toHaveLength(0);

    service.loadProviderConfigs({ thirdPartyProvider: { type: 'xycode' }, other: { baseUrl: 'https://example.com' } }, undefined);
    expect(events).toEqual([{ added: ['other'], removed: [], changed: [] }]);
  });

  it('replaceAll replaces the records and keeps the default pointer', async () => {
    const service = createService({ a: { type: 'xycode' }, b: { type: 'xycode' } });
    await service.setDefaultProviderId('a');

    await service.replaceProviderConfigs({ c: { type: 'xycode' } });
    expect(service.listProviderConfigs()).toEqual({ c: { type: 'xycode' } });
    expect(service.getDefaultProviderId()).toBe('a');
  });

  it('clears the defaultProvider pointer when the default provider is deleted', async () => {
    const service = createService({ thirdPartyProvider: { type: 'xycode' } });
    const pointerEvents: Array<string | undefined> = [];
    service.onDidChangeDefaultProvider((e) => pointerEvents.push(e.id));

    await service.setDefaultProviderId('thirdPartyProvider');
    expect(service.getDefaultProviderId()).toBe('thirdPartyProvider');

    await service.deleteProviderConfig('thirdPartyProvider');
    expect(service.getDefaultProviderId()).toBeUndefined();
    expect(pointerEvents).toEqual(['thirdPartyProvider', undefined]);
  });

  it('a mutation resolves only after the listeners’ waitUntil work completes', async () => {
    const service = createService();
    let persistDone = false;
    service.onDidChangeProviders((e) => {
      e.waitUntil(
        new Promise<void>((resolve) => setTimeout(resolve, 50)).then(() => {
          persistDone = true;
        }),
      );
    });

    await service.setProviderConfig('thirdPartyProvider', { type: 'xycode' });
    expect(persistDone).toBe(true);
  });
});

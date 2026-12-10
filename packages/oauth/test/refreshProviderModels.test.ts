import { describe, expect, it, vi } from 'vitest';

import {
  XY_CODE_PROVIDER_NAME,
  resolveXYCodeOAuthKey,
  resolveXYCodeOAuthRef,
  type ManagedXYCodeConfigShape,
} from '../src/managed-xy-code';
import { refreshProviderModels } from '../src/refreshProviderModels';

type FetchMock = (
  input: Parameters<typeof fetch>[0],
  init?: Parameters<typeof fetch>[1],
) => Promise<Response>;

function fetchInputUrl(input: Parameters<typeof fetch>[0]): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

function makeRefreshHost(initial: ManagedXYCodeConfigShape): {
  current: () => ManagedXYCodeConfigShape;
  removeProvider: ReturnType<typeof vi.fn<(providerId: string) => Promise<ManagedXYCodeConfigShape>>>;
  setConfig: ReturnType<typeof vi.fn<(patch: Partial<ManagedXYCodeConfigShape>) => Promise<ManagedXYCodeConfigShape>>>;
} {
  let persisted = structuredClone(initial);
  const removeProvider = vi.fn(async (providerId: string) => {
    const providers = { ...persisted.providers };
    delete providers[providerId];
    const models = { ...persisted.models };
    let defaultRemoved = false;
    for (const [alias, model] of Object.entries(models)) {
      if (model.provider !== providerId) continue;
      delete models[alias];
      if (persisted.defaultModel === alias) defaultRemoved = true;
    }
    persisted = { ...persisted, providers, models };
    if (defaultRemoved) persisted = { ...persisted, defaultModel: undefined };
    return structuredClone(persisted);
  });
  const setConfig = vi.fn(async (patch: Partial<ManagedXYCodeConfigShape>) => {
    persisted = { ...persisted, ...patch };
    return structuredClone(persisted);
  });
  return {
    current: () => structuredClone(persisted),
    removeProvider,
    setConfig,
  };
}

describe('refreshProviderModels', () => {
  it('refreshes managed XY Code against environment endpoints over persisted config', async () => {
    const configuredBaseUrl = 'https://api.configured.example.test/coding/v1';
    const envBaseUrl = 'https://api.env.example.test/coding/v1';
    const envOauthHost = 'https://auth.env.example.test';
    const configuredOauthKey = resolveXYCodeOAuthKey({ baseUrl: configuredBaseUrl });
    const envOauthRef = resolveXYCodeOAuthRef({
      oauthHost: envOauthHost,
      baseUrl: envBaseUrl,
    });
    const config: ManagedXYCodeConfigShape = {
      providers: {
        [XY_CODE_PROVIDER_NAME]: {
          type: 'xycode',
          baseUrl: configuredBaseUrl,
          apiKey: '',
          oauth: {
            storage: 'file',
            key: configuredOauthKey,
            oauthHost: 'https://auth.xycode.com',
          },
        },
      },
      models: {
        'xy-code/xycode-for-coding': {
          provider: XY_CODE_PROVIDER_NAME,
          model: 'xycode-for-coding',
          maxContextSize: 262144,
          capabilities: ['thinking', 'tool_use'],
        },
      },
      defaultModel: 'xy-code/xycode-for-coding',
      telemetry: true,
    };
    vi.stubEnv('XY_CODE_BASE_URL', envBaseUrl);
    vi.stubEnv('XY_CODE_OAUTH_HOST', envOauthHost);
    const resolveOAuthToken = vi.fn(async (_providerName, oauthRef) => {
      expect(oauthRef).toEqual(envOauthRef);
      return 'env-access-token';
    });
    const fetchMock = vi.fn<FetchMock>(async (input, init) => {
      expect(fetchInputUrl(input)).toBe(`${envBaseUrl}/models`);
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer env-access-token');
      return new Response(
        JSON.stringify({
          data: [
            {
              id: 'xycode-for-coding',
              limit: { context: 262144 },
              reasoning: { type: 'both' },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => config,
      removeProvider: vi.fn(),
      setConfig: vi.fn(),
      resolveOAuthToken,
    });

    expect(result.failed).toEqual([]);
    expect(result.unchanged).toEqual([XY_CODE_PROVIDER_NAME]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(resolveOAuthToken).toHaveBeenCalledWith(XY_CODE_PROVIDER_NAME, envOauthRef);
  });

  it('can refresh only the managed OAuth provider without fetching third-party registries', async () => {
    const baseUrl = 'https://api.example.test/coding/v1';
    const registryUrl = 'https://registry.example.test/v1/models/api.json';
    const config: ManagedXYCodeConfigShape = {
      providers: {
        [XY_CODE_PROVIDER_NAME]: {
          type: 'xycode',
          baseUrl,
          apiKey: '',
          oauth: {
            storage: 'file',
            key: resolveXYCodeOAuthKey({ baseUrl }),
          },
        },
        custom: {
          type: 'openai',
          baseUrl: 'https://custom.example.test/v1',
          apiKey: 'sk-test-token',
          source: { kind: 'apiJson', url: registryUrl, apiKey: 'sk-test-token' },
        },
      },
      models: {
        'xy-code/xycode-for-coding': {
          provider: XY_CODE_PROVIDER_NAME,
          model: 'xycode-for-coding',
          maxContextSize: 262144,
          capabilities: ['thinking', 'tool_use'],
          displayName: 'Old XYCode',
        },
        'custom/m1': {
          provider: 'custom',
          model: 'm1',
          maxContextSize: 131072,
          capabilities: ['tool_use'],
          displayName: 'Custom M1',
        },
      },
      defaultModel: 'xy-code/xycode-for-coding',
      telemetry: true,
    };
    const host = makeRefreshHost(config);
    const resolveOAuthToken = vi.fn(async () => 'oauth-access-token');
    const fetchMock = vi.fn<FetchMock>(async (input, init) => {
      expect(fetchInputUrl(input)).toBe(`${baseUrl}/models`);
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer oauth-access-token');
      return new Response(
        JSON.stringify({
          data: [
            {
              id: 'xycode-for-coding',
              limit: { context: 262144 },
              reasoning: { type: 'both' },
              display_name: 'Fresh XYCode',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels(
      {
        getConfig: async () => host.current(),
        removeProvider: host.removeProvider,
        setConfig: host.setConfig,
        resolveOAuthToken,
      },
      { scope: 'oauth' },
    );

    expect(result.failed).toEqual([]);
    expect(result.changed).toEqual([
      {
        providerId: XY_CODE_PROVIDER_NAME,
        providerName: 'XY Code',
        added: 0,
        removed: 0,
      },
    ]);
    expect(result.unchanged).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(host.current().models?.['xy-code/xycode-for-coding']?.displayName).toBe('Fresh XYCode');
    expect(host.current().models?.['custom/m1']?.displayName).toBe('Custom M1');
  });

  it('refreshes custom-registry model capabilities even when model ids are unchanged', async () => {
    const registryUrl = 'https://registry.example.test/v1/models/api.json';
    const providerId = 'example_chat-completions';
    const siblingProviderId = 'example_messages';
    const modelId = 'reasoner-pro';
    const modelAlias = `${providerId}/${modelId}`;
    const siblingModelAlias = `${siblingProviderId}/${modelId}`;
    const userAlias = 'my-reasoner';
    const userAliasModel = {
      provider: providerId,
      model: modelId,
      maxContextSize: 262144,
      capabilities: ['tool_use'],
      displayName: 'My Reasoner',
    };
    const host = makeRefreshHost({
      providers: {
        [providerId]: {
          type: 'openai',
          baseUrl: 'https://api.example.test/v1',
          apiKey: 'sk-test-token',
          source: { kind: 'apiJson', url: registryUrl, apiKey: 'sk-test-token' },
        },
        [siblingProviderId]: {
          type: 'anthropic',
          baseUrl: 'https://messages.example.test',
          apiKey: 'sk-test-token',
          source: { kind: 'apiJson', url: registryUrl, apiKey: 'sk-test-token' },
        },
      },
      models: {
        [modelAlias]: {
          provider: providerId,
          model: modelId,
          maxContextSize: 262144,
          capabilities: ['tool_use'],
          displayName: 'Reasoner Pro',
        },
        [siblingModelAlias]: {
          provider: siblingProviderId,
          model: modelId,
          maxContextSize: 262144,
          capabilities: ['tool_use'],
          displayName: 'Reasoner Pro',
        },
        [userAlias]: userAliasModel,
      },
      defaultModel: modelAlias,
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(async (input, init) => {
      expect(fetchInputUrl(input)).toBe(registryUrl);
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer sk-test-token');
      return new Response(
        JSON.stringify({
          [providerId]: {
            id: providerId,
            name: 'Example Chat Completions',
            api: 'https://api.example.test/v1',
            type: 'openai',
            models: {
              [modelId]: {
                id: modelId,
                name: 'Reasoner Pro',
                limit: { context: 262144, output: 262144 },
                tool_call: true,
                reasoning: true,
                modalities: { input: ['text', 'image', 'video'], output: ['text'] },
              },
            },
          },
          [siblingProviderId]: {
            id: siblingProviderId,
            name: 'Example Messages',
            api: 'https://messages.example.test',
            type: 'anthropic',
            models: {
              [modelId]: {
                id: modelId,
                name: 'Reasoner Pro',
                limit: { context: 262144, output: 262144 },
                tool_call: true,
                reasoning: true,
                modalities: { input: ['text', 'image', 'video'], output: ['text'] },
              },
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.failed).toEqual([]);
    expect(result.unchanged).toEqual([]);
    expect(result.changed).toEqual([
      {
        providerId,
        providerName: 'Example Chat Completions',
        added: 0,
        removed: 0,
      },
      {
        providerId: siblingProviderId,
        providerName: 'Example Messages',
        added: 0,
        removed: 0,
      },
    ]);
    expect(host.removeProvider).toHaveBeenCalledWith(providerId);
    expect(host.removeProvider).toHaveBeenCalledWith(siblingProviderId);
    expect(host.setConfig).toHaveBeenCalledTimes(1);
    expect(host.current().models?.[modelAlias]?.capabilities).toEqual([
      'tool_use',
      'thinking',
      'image_in',
      'video_in',
    ]);
    expect(host.current().models?.[siblingModelAlias]?.capabilities).toEqual([
      'tool_use',
      'thinking',
      'image_in',
      'video_in',
    ]);
    expect(host.current().models?.[userAlias]).toEqual(userAliasModel);
  });

  it('persists upgrade metadata without changing the default model', async () => {
    const registryUrl = 'https://registry.example.test/v1/models/api.json';
    const providerId = 'example_chat-completions';
    const currentAlias = `${providerId}/current`;
    const host = makeRefreshHost({
      providers: {
        [providerId]: {
          type: 'openai',
          baseUrl: 'https://api.example.test/v1',
          apiKey: 'sk-test-token',
          source: { kind: 'apiJson', url: registryUrl, apiKey: 'sk-test-token' },
        },
      },
      models: {
        [currentAlias]: {
          provider: providerId,
          model: 'current',
          maxContextSize: 131072,
          capabilities: ['tool_use'],
          displayName: 'current',
        },
        [`${providerId}/next`]: {
          provider: providerId,
          model: 'next',
          maxContextSize: 131072,
          capabilities: ['tool_use'],
          displayName: 'next',
          defaultEffort: 'high',
        },
      },
      defaultModel: currentAlias,
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);
    vi.stubGlobal(
      'fetch',
      vi.fn<FetchMock>(async () => {
        return new Response(
          JSON.stringify({
            [providerId]: {
              id: providerId,
              name: 'Example',
              api: 'https://api.example.test/v1',
              type: 'openai',
              models: {
                current: {
                  id: 'current',
                  upgrade: {
                    model: 'next',
                    migration_markdown: 'Use next',
                    retirement_at: '2030-01-01T00:00:00Z',
                  },
                },
                next: { id: 'next', default_effort: 'high' },
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result).toEqual({
      changed: [{ providerId, providerName: 'Example', added: 0, removed: 0 }],
      unchanged: [],
      failed: [],
    });
    expect(host.current().models?.[currentAlias]).toMatchObject({
      upgrade: {
        model: `${providerId}/next`,
        migrationMarkdown: 'Use next',
        retirementAt: '2030-01-01T00:00:00Z',
      },
    });
    expect(host.current().defaultModel).toBe(currentAlias);
    expect(host.setConfig).toHaveBeenCalledTimes(1);
  });

  describe('when the registry drops the default model', () => {
    const registryUrl = 'https://registry.example.test/v1/models/api.json';
    const providerId = 'example_chat-completions';
    const legacyAlias = `${providerId}/legacy`;
    const nextAlias = `${providerId}/next`;

    async function refreshWithRegistryModels(models: Record<string, unknown>) {
      const host = makeRefreshHost({
        providers: {
          [providerId]: {
            type: 'openai',
            baseUrl: 'https://api.example.test/v1',
            apiKey: 'sk-test-token',
            source: { kind: 'apiJson', url: registryUrl, apiKey: 'sk-test-token' },
          },
        },
        models: {
          [legacyAlias]: {
            provider: providerId,
            model: 'legacy',
            maxContextSize: 131072,
            upgrade: { model: nextAlias, migrationMarkdown: 'Use next' },
          },
          [nextAlias]: { provider: providerId, model: 'next', maxContextSize: 131072 },
        },
        defaultModel: legacyAlias,
        thinking: { enabled: true, effort: 'low' },
      } as unknown as ManagedXYCodeConfigShape);
      vi.stubGlobal(
        'fetch',
        vi.fn<FetchMock>(async () => {
          return new Response(
            JSON.stringify({
              [providerId]: {
                id: providerId,
                name: 'Example',
                api: 'https://api.example.test/v1',
                type: 'openai',
                models,
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }),
      );
      const result = await refreshProviderModels({
        getConfig: async () => host.current(),
        removeProvider: host.removeProvider,
        setConfig: host.setConfig,
        resolveOAuthToken: vi.fn(),
      });
      return { host, result };
    }

    it('moves the default to the upgrade target the dropped model declared, keeping thinking', async () => {
      const { host, result } = await refreshWithRegistryModels({ next: { id: 'next' } });

      expect(result.retiredDefault).toEqual({
        from: legacyAlias,
        to: nextAlias,
        fromModel: expect.objectContaining({ model: 'legacy' }),
      });
      expect(host.current().models?.[legacyAlias]).toBeUndefined();
      expect(host.current().defaultModel).toBe(nextAlias);
      expect(host.current().thinking).toEqual({ enabled: true, effort: 'low' });
    });

    it('clears the default when the declared target is gone too', async () => {
      const { host, result } = await refreshWithRegistryModels({ other: { id: 'other' } });

      expect(result.retiredDefault).toBeUndefined();
      expect(host.current().defaultModel).toBeUndefined();
      expect(host.current().thinking).toBeUndefined();
    });
  });

  it('adds custom-registry providers that appear under an existing source URL', async () => {
    const registryUrl = 'https://registry.example.test/v1/models/api.json';
    const apiKey = 'sk-test-token';
    const source = { kind: 'apiJson', url: registryUrl, apiKey };
    const host = makeRefreshHost({
      providers: {
        a: {
          type: 'openai',
          baseUrl: 'https://a.example.test/v1',
          apiKey,
          source,
        },
      },
      models: {
        'a/m1': {
          provider: 'a',
          model: 'm1',
          maxContextSize: 131072,
          capabilities: ['tool_use'],
          displayName: 'm1',
        },
      },
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(async (input, init) => {
      expect(fetchInputUrl(input)).toBe(registryUrl);
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer sk-test-token');
      return new Response(
        JSON.stringify({
          a: {
            id: 'a',
            name: 'Provider A',
            api: 'https://a.example.test/v1',
            type: 'openai',
            models: { m1: { id: 'm1' } },
          },
          b: {
            id: 'b',
            name: 'Provider B',
            api: 'https://b.example.test/v1',
            type: 'openai',
            models: { m1: { id: 'm1' } },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.failed).toEqual([]);
    expect(result.unchanged).toEqual(['a']);
    expect(result.changed).toEqual([
      {
        providerId: 'b',
        providerName: 'Provider B',
        added: 1,
        removed: 0,
      },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(host.removeProvider).not.toHaveBeenCalled();
    expect(host.setConfig).toHaveBeenCalledTimes(1);
    expect(Object.keys(host.current().providers).toSorted()).toEqual(['a', 'b']);
    expect(host.current().providers['b']).toMatchObject({
      type: 'openai',
      baseUrl: 'https://b.example.test/v1',
      apiKey,
      source,
    });
    expect(host.current().models?.['b/m1']).toEqual({
      provider: 'b',
      model: 'm1',
      maxContextSize: 131072,
      capabilities: ['tool_use'],
      displayName: 'm1',
    });
  });

  it('removes custom-registry providers that disappear from an existing source URL', async () => {
    const registryUrl = 'https://registry.example.test/v1/models/api.json';
    const apiKey = 'sk-test-token';
    const source = { kind: 'apiJson', url: registryUrl, apiKey };
    const host = makeRefreshHost({
      providers: {
        a: {
          type: 'openai',
          baseUrl: 'https://a.example.test/v1',
          apiKey,
          source,
        },
        b: {
          type: 'openai',
          baseUrl: 'https://b.example.test/v1',
          apiKey,
          source,
        },
      },
      models: {
        'a/m1': {
          provider: 'a',
          model: 'm1',
          maxContextSize: 131072,
          capabilities: ['tool_use'],
          displayName: 'm1',
        },
        'b/m1': {
          provider: 'b',
          model: 'm1',
          maxContextSize: 131072,
          capabilities: ['tool_use'],
          displayName: 'm1',
        },
        'my-b': {
          provider: 'b',
          model: 'm1',
          maxContextSize: 131072,
          capabilities: ['tool_use'],
          displayName: 'My B',
        },
      },
      defaultModel: 'my-b',
      thinking: { enabled: true },
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(async (input, init) => {
      expect(fetchInputUrl(input)).toBe(registryUrl);
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer sk-test-token');
      return new Response(
        JSON.stringify({
          a: {
            id: 'a',
            name: 'Provider A',
            api: 'https://a.example.test/v1',
            type: 'openai',
            models: { m1: { id: 'm1' } },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.failed).toEqual([]);
    expect(result.unchanged).toEqual(['a']);
    expect(result.changed).toEqual([
      {
        providerId: 'b',
        providerName: 'b',
        added: 0,
        removed: 1,
      },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(host.removeProvider).toHaveBeenCalledWith('b');
    expect(host.setConfig).toHaveBeenCalledTimes(1);
    expect(Object.keys(host.current().providers)).toEqual(['a']);
    expect(host.current().models?.['a/m1']).toBeDefined();
    expect(host.current().models?.['b/m1']).toBeUndefined();
    expect(host.current().models?.['my-b']).toBeUndefined();
    expect(host.current().defaultModel).toBeUndefined();
    expect(host.current().thinking).toBeUndefined();
  });

  it('coalesces duplicate custom-registry source URLs without reporting config-only changes', async () => {
    const registryUrl = 'https://registry.example.test/v1/models/api.json';
    const oldSource = { kind: 'apiJson', url: registryUrl, apiKey: 'sk-old-token' };
    const newSource = { kind: 'apiJson', url: registryUrl, apiKey: 'sk-new-token' };
    const host = makeRefreshHost({
      providers: {
        a: {
          type: 'openai',
          baseUrl: 'https://a.example.test/v1',
          apiKey: 'sk-old-token',
          source: oldSource,
        },
        b: {
          type: 'openai',
          baseUrl: 'https://b.example.test/v1',
          apiKey: 'sk-new-token',
          source: newSource,
        },
      },
      models: {
        'a/m1': {
          provider: 'a',
          model: 'm1',
          maxContextSize: 131072,
          capabilities: ['tool_use'],
          displayName: 'm1',
        },
        'b/m1': {
          provider: 'b',
          model: 'm1',
          maxContextSize: 131072,
          capabilities: ['tool_use'],
          displayName: 'm1',
        },
      },
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(async (input, init) => {
      expect(fetchInputUrl(input)).toBe(registryUrl);
      const authorization = new Headers(init?.headers).get('authorization');
      if (authorization === 'Bearer sk-old-token') {
        return new Response(JSON.stringify({ message: 'expired token' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      expect(authorization).toBe('Bearer sk-new-token');
      return new Response(
        JSON.stringify({
          a: {
            id: 'a',
            name: 'Provider A',
            api: 'https://a.example.test/v1',
            type: 'openai',
            models: { m1: { id: 'm1' } },
          },
          b: {
            id: 'b',
            name: 'Provider B',
            api: 'https://b.example.test/v1',
            type: 'openai',
            models: { m1: { id: 'm1' }, m2: { id: 'm2' } },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.failed).toEqual([]);
    expect(result.unchanged).toEqual(['a']);
    expect(result.changed).toEqual([
      {
        providerId: 'b',
        providerName: 'Provider B',
        added: 1,
        removed: 0,
      },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(host.removeProvider).toHaveBeenCalledWith('a');
    expect(host.removeProvider).toHaveBeenCalledWith('b');
    expect(host.setConfig).toHaveBeenCalledTimes(1);
    expect(host.current().providers['a']?.['source']).toEqual(newSource);
    expect(host.current().providers['b']?.['source']).toEqual(newSource);
    expect(host.current().providers['a']?.apiKey).toBe('sk-new-token');
    expect(host.current().providers['b']?.apiKey).toBe('sk-new-token');
    expect(host.current().models?.['b/m2']).toEqual({
      provider: 'b',
      model: 'm2',
      maxContextSize: 131072,
      capabilities: ['tool_use'],
      displayName: 'm2',
    });
  });

  it('ignores user-defined aliases when custom-registry metadata is unchanged', async () => {
    const registryUrl = 'https://registry.example.test/v1/models/api.json';
    const providerId = 'example_chat-completions';
    const modelId = 'reasoner-pro';
    const modelAlias = `${providerId}/${modelId}`;
    const userAlias = 'my-reasoner';
    const richCapabilities = ['tool_use', 'thinking', 'image_in'];
    const userAliasModel = {
      provider: providerId,
      model: modelId,
      maxContextSize: 262144,
      capabilities: ['tool_use'],
      displayName: 'My Reasoner',
    };
    const host = makeRefreshHost({
      providers: {
        [providerId]: {
          type: 'openai',
          baseUrl: 'https://api.example.test/v1',
          apiKey: 'sk-test-token',
          source: { kind: 'apiJson', url: registryUrl, apiKey: 'sk-test-token' },
        },
      },
      models: {
        [modelAlias]: {
          provider: providerId,
          model: modelId,
          maxContextSize: 262144,
          maxOutputSize: 262144,
          capabilities: richCapabilities,
          displayName: 'Reasoner Pro',
        },
        [userAlias]: userAliasModel,
      },
      defaultModel: userAlias,
      thinking: { enabled: false },
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(async (input, init) => {
      expect(fetchInputUrl(input)).toBe(registryUrl);
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer sk-test-token');
      return new Response(
        JSON.stringify({
          [providerId]: {
            id: providerId,
            name: 'Example Chat Completions',
            api: 'https://api.example.test/v1',
            type: 'openai',
            models: {
              [modelId]: {
                id: modelId,
                name: 'Reasoner Pro',
                limit: { context: 262144, output: 262144 },
                tool_call: true,
                reasoning: true,
                modalities: { input: ['text', 'image'], output: ['text'] },
              },
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.failed).toEqual([]);
    expect(result.changed).toEqual([]);
    expect(result.unchanged).toEqual([providerId]);
    expect(host.removeProvider).not.toHaveBeenCalled();
    expect(host.setConfig).not.toHaveBeenCalled();
    expect(host.current().models?.[userAlias]).toEqual(userAliasModel);
    expect(host.current().defaultModel).toBe(userAlias);
    expect(host.current().thinking?.enabled).toBe(false);
  });

  it('ignores field order when custom-registry metadata is unchanged', async () => {
    const registryUrl = 'https://registry.example.test/v1/models/api.json';
    const providerId = 'example_chat-completions';
    const modelId = 'reasoner-pro';
    const modelAlias = `${providerId}/${modelId}`;
    const host = makeRefreshHost({
      providers: {
        [providerId]: {
          source: { kind: 'apiJson', url: registryUrl, apiKey: 'sk-test-token' },
          apiKey: 'sk-test-token',
          baseUrl: 'https://api.example.test/v1',
          type: 'openai',
        },
      },
      models: {
        [modelAlias]: {
          provider: providerId,
          model: modelId,
          maxContextSize: 262144,
          capabilities: ['tool_use', 'thinking'],
          displayName: 'Reasoner Pro',
          supportEfforts: ['low', 'high'],
          maxOutputSize: 32768,
        },
      },
      defaultModel: modelAlias,
    } as unknown as ManagedXYCodeConfigShape);

    vi.stubGlobal(
      'fetch',
      vi.fn<FetchMock>(
        async () =>
          new Response(
            JSON.stringify({
              [providerId]: {
                id: providerId,
                name: 'Example Chat Completions',
                api: 'https://api.example.test/v1',
                type: 'openai',
                models: {
                  [modelId]: {
                    id: modelId,
                    name: 'Reasoner Pro',
                    limit: { context: 262144, output: 32768 },
                    tool_call: true,
                    reasoning: true,
                    support_efforts: ['low', 'high'],
                  },
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
      ),
    );

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.failed).toEqual([]);
    expect(result.changed).toEqual([]);
    expect(result.unchanged).toEqual([providerId]);
    expect(host.removeProvider).not.toHaveBeenCalled();
    expect(host.setConfig).not.toHaveBeenCalled();
  });

  it('forces default thinking on when the refreshed default model cannot disable thinking', async () => {
    const host = makeRefreshHost({
      providers: {
        [XY_CODE_PROVIDER_NAME]: {
          type: 'xycode',
          apiKey: '',
          oauth: { storage: 'file', key: 'oauth/xy-code' },
        },
      },
      models: {
        'xy-code/xycode-deep-coder': {
          provider: XY_CODE_PROVIDER_NAME,
          model: 'xycode-deep-coder',
          maxContextSize: 262144,
          capabilities: ['thinking', 'tool_use'],
        },
      },
      defaultModel: 'xy-code/xycode-deep-coder',
      thinking: { enabled: false },
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(
      async () =>
        new Response(
          JSON.stringify({
            data: [
              {
                id: 'xycode-deep-coder',
                limit: { context: 262144 },
                reasoning: { type: 'only' },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(async () => 'oauth-access-token'),
    });

    expect(result.failed).toEqual([]);
    expect(host.current().models?.['xy-code/xycode-deep-coder']?.capabilities).toEqual([
      'thinking',
      'always_thinking',
      'tool_use',
    ]);
    expect(host.current().defaultModel).toBe('xy-code/xycode-deep-coder');
    expect(host.current().thinking?.enabled).toBe(true);
  });

  it('refreshes a hand-configured API-key provider pointing at the managed endpoint', async () => {
    const baseUrl = 'https://api.managed.example.test/coding/v1';
    vi.stubEnv('XY_CODE_BASE_URL', baseUrl);
    const userAliasModel = {
      provider: 'my-xycode',
      model: 'xycode-for-coding',
      maxContextSize: 131072,
      capabilities: ['tool_use'],
      displayName: 'My Coding',
    };
    const host = makeRefreshHost({
      providers: {
        'my-xycode': {
          type: 'xycode',
          baseUrl,
          apiKey: 'sk-distributed-key',
        },
      },
      models: {
        'my-xycode/xycode-for-coding': {
          provider: 'my-xycode',
          model: 'xycode-for-coding',
          maxContextSize: 262144,
          capabilities: ['tool_use'],
          displayName: 'Old XYCode',
        },
        'my-xycode/xycode-old': {
          provider: 'my-xycode',
          model: 'xycode-old',
          maxContextSize: 131072,
          capabilities: ['tool_use'],
        },
        'my-fav': userAliasModel,
      },
      defaultModel: 'my-xycode/xycode-for-coding',
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(async (input, init) => {
      expect(fetchInputUrl(input)).toBe(`${baseUrl}/models`);
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer sk-distributed-key');
      return new Response(
        JSON.stringify({
          data: [
            {
              id: 'xycode-for-coding',
              limit: { context: 262144 },
              reasoning: { type: 'both' },
              display_name: 'Fresh XYCode',
            },
            { id: 'xycode-k2', limit: { context: 131072 } },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.failed).toEqual([]);
    expect(result.changed).toEqual([
      { providerId: 'my-xycode', providerName: 'my-xycode', added: 1, removed: 1 },
    ]);
    expect(host.current().providers['my-xycode']).toEqual({
      type: 'xycode',
      baseUrl,
      apiKey: 'sk-distributed-key',
    });
    expect(host.current().models?.['my-xycode/xycode-for-coding']?.displayName).toBe('Fresh XYCode');
    expect(host.current().models?.['my-xycode/xycode-for-coding']?.capabilities).toEqual([
      'thinking',
      'tool_use',
    ]);
    expect(host.current().models?.['my-xycode/xycode-k2']).toBeDefined();
    expect(host.current().models?.['my-xycode/xycode-old']).toBeUndefined();
    expect(host.current().models?.['my-fav']).toEqual(userAliasModel);
    expect(host.current().defaultModel).toBe('my-xycode/xycode-for-coding');
  });

  it('resolves the API key from the provider env sub-table when api_key is empty', async () => {
    const baseUrl = 'https://api.managed.example.test/coding/v1';
    vi.stubEnv('XY_CODE_BASE_URL', baseUrl);
    const host = makeRefreshHost({
      providers: {
        'my-xycode': {
          type: 'xycode',
          baseUrl,
          apiKey: '',
          env: { XY_CODE_API_KEY: 'sk-env-key' },
        },
      },
      models: {
        'my-xycode/xycode-for-coding': {
          provider: 'my-xycode',
          model: 'xycode-for-coding',
          maxContextSize: 262144,
          capabilities: ['thinking', 'tool_use'],
        },
      },
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(async (input, init) => {
      expect(fetchInputUrl(input)).toBe(`${baseUrl}/models`);
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer sk-env-key');
      return new Response(
        JSON.stringify({
          data: [
            { id: 'xycode-for-coding', limit: { context: 262144 }, reasoning: { type: 'both' } },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.failed).toEqual([]);
    expect(result.unchanged).toEqual(['my-xycode']);
    expect(host.setConfig).not.toHaveBeenCalled();
  });

  it('matches the managed endpoint even with a trailing slash on the configured baseUrl', async () => {
    vi.stubEnv('XY_CODE_BASE_URL', 'https://api.managed.example.test/coding/v1');
    const host = makeRefreshHost({
      providers: {
        'my-xycode': {
          type: 'xycode',
          baseUrl: 'https://api.managed.example.test/coding/v1/',
          apiKey: 'sk-distributed-key',
        },
      },
      models: {},
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(async (input) => {
      expect(fetchInputUrl(input)).toBe('https://api.managed.example.test/coding/v1/models');
      return new Response(
        JSON.stringify({ data: [{ id: 'xycode-for-coding', limit: { context: 262144 } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.failed).toEqual([]);
    expect(result.changed).toEqual([
      { providerId: 'my-xycode', providerName: 'my-xycode', added: 1, removed: 0 },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not refresh API-key providers pointing at non-managed endpoints', async () => {
    vi.stubEnv('XY_CODE_BASE_URL', 'https://api.managed.example.test/coding/v1');
    const host = makeRefreshHost({
      providers: {
        gateway: {
          type: 'xycode',
          baseUrl: 'https://gateway.example.test/v1',
          apiKey: 'sk-gateway-key',
        },
        'moonshot-lookalike': {
          type: 'xycode',
          baseUrl: 'https://api.moonshot.cn/v1',
          apiKey: 'sk-platform-key',
        },
      },
      models: {},
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>();
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result).toEqual({ changed: [], unchanged: [], failed: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refreshes a hand-written managed:xy-code provider that uses an API key instead of OAuth', async () => {
    const baseUrl = 'https://api.managed.example.test/coding/v1';
    vi.stubEnv('XY_CODE_BASE_URL', baseUrl);
    const host = makeRefreshHost({
      providers: {
        [XY_CODE_PROVIDER_NAME]: {
          type: 'xycode',
          baseUrl,
          apiKey: 'sk-distributed-key',
        },
      },
      models: {
        'xy-code/xycode-for-coding': {
          provider: XY_CODE_PROVIDER_NAME,
          model: 'xycode-for-coding',
          maxContextSize: 262144,
          capabilities: ['tool_use'],
          displayName: 'Old XYCode',
        },
      },
      defaultModel: 'xy-code/xycode-for-coding',
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const resolveOAuthToken = vi.fn(async () => 'oauth-access-token');
    const fetchMock = vi.fn<FetchMock>(async (input, init) => {
      expect(fetchInputUrl(input)).toBe(`${baseUrl}/models`);
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer sk-distributed-key');
      return new Response(
        JSON.stringify({
          data: [
            {
              id: 'xycode-for-coding',
              limit: { context: 262144 },
              reasoning: { type: 'both' },
              display_name: 'Fresh XYCode',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken,
    });

    expect(result.failed).toEqual([]);
    expect(result.changed).toEqual([
      {
        providerId: XY_CODE_PROVIDER_NAME,
        providerName: XY_CODE_PROVIDER_NAME,
        added: 0,
        removed: 0,
      },
    ]);
    expect(resolveOAuthToken).not.toHaveBeenCalled();
    expect(host.current().providers[XY_CODE_PROVIDER_NAME]).toEqual({
      type: 'xycode',
      baseUrl,
      apiKey: 'sk-distributed-key',
    });
    expect(host.current().services).toBeUndefined();
    expect(host.current().models?.['xy-code/xycode-for-coding']?.displayName).toBe('Fresh XYCode');
    expect(host.current().defaultModel).toBe('xy-code/xycode-for-coding');
  });

  it('reports a failed refresh and keeps config when the managed endpoint rejects the API key', async () => {
    const baseUrl = 'https://api.managed.example.test/coding/v1';
    vi.stubEnv('XY_CODE_BASE_URL', baseUrl);
    const host = makeRefreshHost({
      providers: {
        'my-xycode': {
          type: 'xycode',
          baseUrl,
          apiKey: 'sk-revoked-key',
        },
      },
      models: {
        'my-xycode/xycode-for-coding': {
          provider: 'my-xycode',
          model: 'xycode-for-coding',
          maxContextSize: 262144,
          capabilities: ['tool_use'],
        },
      },
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(
      async () =>
        new Response(JSON.stringify({ error: { message: 'invalid key' } }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.changed).toEqual([]);
    expect(result.failed).toHaveLength(1);
    expect(result.failed[0]?.provider).toBe('my-xycode');
    expect(result.failed[0]?.reason).toContain('the API key');
    expect(host.setConfig).not.toHaveBeenCalled();
    expect(host.current().models?.['my-xycode/xycode-for-coding']).toBeDefined();
  });

  it('skips the API-key refresh when the managed endpoint returns no models', async () => {
    const baseUrl = 'https://api.managed.example.test/coding/v1';
    vi.stubEnv('XY_CODE_BASE_URL', baseUrl);
    const host = makeRefreshHost({
      providers: {
        'my-xycode': {
          type: 'xycode',
          baseUrl,
          apiKey: 'sk-distributed-key',
        },
      },
      models: {
        'my-xycode/xycode-for-coding': {
          provider: 'my-xycode',
          model: 'xycode-for-coding',
          maxContextSize: 262144,
          capabilities: ['tool_use'],
        },
      },
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(
      async () =>
        new Response(JSON.stringify({ data: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result).toEqual({ changed: [], unchanged: [], failed: [] });
    expect(host.setConfig).not.toHaveBeenCalled();
    expect(host.current().models?.['my-xycode/xycode-for-coding']).toBeDefined();
  });

  it('writes defaultProvider back when refreshing the provider it points at', async () => {
    const baseUrl = 'https://api.managed.example.test/coding/v1';
    vi.stubEnv('XY_CODE_BASE_URL', baseUrl);
    const host = makeRefreshHost({
      providers: {
        'my-xycode': {
          type: 'xycode',
          baseUrl,
          apiKey: 'sk-distributed-key',
        },
      },
      models: {
        'my-xycode/xycode-for-coding': {
          provider: 'my-xycode',
          model: 'xycode-for-coding',
          maxContextSize: 262144,
          capabilities: ['tool_use'],
          displayName: 'Old XYCode',
        },
      },
      defaultProvider: 'my-xycode',
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(
      async () =>
        new Response(
          JSON.stringify({
            data: [
              {
                id: 'xycode-for-coding',
                limit: { context: 262144 },
                reasoning: { type: 'both' },
                display_name: 'Fresh XYCode',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.failed).toEqual([]);
    expect(result.changed).toHaveLength(1);
    expect(host.setConfig).toHaveBeenCalledWith(
      expect.objectContaining({ defaultProvider: 'my-xycode' }),
    );
    expect(host.current()['defaultProvider']).toBe('my-xycode');
  });

  it('leaves registry-sourced providers at the managed base URL to the registry branch', async () => {
    const baseUrl = 'https://api.managed.example.test/coding/v1';
    vi.stubEnv('XY_CODE_BASE_URL', baseUrl);
    const registryUrl = 'https://registry.example.test/v1/models/api.json';
    const host = makeRefreshHost({
      providers: {
        custom: {
          type: 'xycode',
          baseUrl,
          apiKey: 'sk-test-token',
          source: { kind: 'apiJson', url: registryUrl, apiKey: 'sk-test-token' },
        },
      },
      models: {
        'custom/m1': {
          provider: 'custom',
          model: 'm1',
          maxContextSize: 131072,
          capabilities: ['tool_use'],
          displayName: 'm1',
        },
      },
      telemetry: true,
    } as unknown as ManagedXYCodeConfigShape);

    const fetchMock = vi.fn<FetchMock>(async (input) => {
      expect(fetchInputUrl(input)).toBe(registryUrl);
      return new Response(
        JSON.stringify({
          custom: {
            id: 'custom',
            name: 'Custom',
            api: baseUrl,
            type: 'xycode',
            models: { m1: { id: 'm1' } },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshProviderModels({
      getConfig: async () => host.current(),
      removeProvider: host.removeProvider,
      setConfig: host.setConfig,
      resolveOAuthToken: vi.fn(),
    });

    expect(result.failed).toEqual([]);
    expect(result.unchanged).toEqual(['custom']);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(host.setConfig).not.toHaveBeenCalled();
  });
});

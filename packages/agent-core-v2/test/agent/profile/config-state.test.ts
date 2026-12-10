import { contentsOf } from '@xy-code/core/llm/requester';
import type { Loop } from '@xy-code/core/loop/index';
import { say } from '@xy-code/testkit/model';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { IConfigService } from '#/app/config/config';
import { errorFromLlmMessage } from '#/features/providerCatalog/catalog/errors';
import { IAgentLoopService } from '#/agent/loop/loop';
import { ITelemetryService } from '#/app/telemetry/telemetry';
import type { ModelRecord } from '#/features/providerCatalog/catalog/model/model';
import {
  configServices,
  createTestAgent,
  InMemoryWireRecordPersistence,
  modelProviderOptionServices,
  telemetryServices,
  useTestkitModel,
  wireRecordPersistenceServices,
  type TestAgentContext,
} from '../../harness';
import { recordingTelemetry, type TelemetryRecord } from '../../app/telemetry/stubs';
import { IProviderCatalogService } from '#/features/providerCatalog/catalog/providerCatalogService';

type TestXYCodeConfig = ReturnType<Parameters<typeof configServices>[0]>;
type TestProtocolModelConfig = NonNullable<TestXYCodeConfig['models']>[string] &
  Pick<ModelRecord, 'protocol'>;

describe('ConfigState model capabilities', () => {
  let ctx: TestAgentContext;
  let profile: IAgentLoopService;
  let requester: IAgentLoopService;
  let xyCodeConfig: TestXYCodeConfig;
  let records: TelemetryRecord[];
  const model = useTestkitModel();

  beforeEach(() => {
    xyCodeConfig = {
      providers: {},
    };
    records = [];
    ctx = createTestAgent(
      configServices(() => xyCodeConfig),
      telemetryServices(recordingTelemetry(records)),
      { model: model() },
    );
    profile = ctx.get(IAgentLoopService);
    requester = ctx.get(IAgentLoopService);
  });

  afterEach(async () => {
    try {
      await ctx.expectResumeMatches();
    } finally {
      await ctx.dispose();
    }
  });

  it('computes provider and model capabilities from config metadata', () => {
    xyCodeConfig = {
      providers: {
        xycode: {
          type: 'xycode',
          apiKey: 'test-key',
          baseUrl: 'https://api.example.test/v1',
        },
      },
      models: {
        'xy-code/xycode-for-coding': {
          provider: 'xycode',
          model: 'xycode-for-coding',
          maxContextSize: 1_000_000,
          supportEfforts: ['low', 'high'],
          capabilities: ['image_in', 'video_in', 'thinking', 'tool_use'],
        },
      },
    };

    profile.update({ modelAlias: 'xy-code/xycode-for-coding' });

    expect(profile.getModel()).toBe('xy-code/xycode-for-coding');
    expect(ctx.modelResolver.get('xy-code/xycode-for-coding').spec.name).toBe('xycode-for-coding');
    expect(ctx.modelResolver.get('xy-code/xycode-for-coding').spec.maxContextSize).toBe(1_000_000);
    expect(profile.getModelCapabilities()).toMatchObject({
      image_in: true,
      video_in: true,
      audio_in: false,
      thinking: true,
      tool_use: true,
    });
  });

  it('republishes the model status slice on demand', () => {
    xyCodeConfig = {
      providers: {
        xycode: {
          type: 'xycode',
          apiKey: 'test-key',
          baseUrl: 'https://api.example.test/v1',
        },
      },
      models: {
        'xy-code/xycode-for-coding': {
          provider: 'xycode',
          model: 'xycode-for-coding',
          maxContextSize: 1_000_000,
          supportEfforts: ['low', 'high'],
        },
      },
    };
    profile.update({ modelAlias: 'xy-code/xycode-for-coding' });
    const before = ctx.allEvents.filter((entry) => entry.event === 'agent.status.updated').length;

    profile.republishStatus();

    const statuses = ctx.allEvents.filter((entry) => entry.event === 'agent.status.updated');
    expect(statuses).toHaveLength(before + 1);
    expect(statuses.at(-1)?.args).toMatchObject({
      model: 'xy-code/xycode-for-coding',
      maxContextTokens: 1_000_000,
    });
  });

  it('omits maxContextTokens when the bound model no longer resolves', () => {
    profile.update({ modelAlias: 'ghost/model' });

    const statuses = ctx.allEvents.filter((entry) => entry.event === 'agent.status.updated');
    expect(statuses.length).toBeGreaterThan(0);
    const last = statuses.at(-1)?.args as { model?: string; maxContextTokens?: number };
    expect(last.model).toBe('ghost/model');
    expect(last.maxContextTokens).toBeUndefined();
  });

  it('tracks thinking_toggle with the effort payload when effort changes', () => {
    xyCodeConfig = {
      providers: {
        xycode: {
          type: 'xycode',
          apiKey: 'test-key',
          baseUrl: 'https://api.example.test/v1',
        },
      },
      models: {
        'xy-code/xycode-for-coding': {
          provider: 'xycode',
          model: 'xycode-for-coding',
          maxContextSize: 1_000_000,
          capabilities: ['thinking'],
          supportEfforts: ['low', 'high'],
        },
      },
    };
    profile.update({ modelAlias: 'xy-code/xycode-for-coding' });
    profile.setThinking('off');
    records.length = 0;

    profile.setThinking('low');

    expect(records).toContainEqual({
      event: 'thinking_toggle',
      properties: {
        agent_id: 'main',
        enabled: true,
        effort: 'low',
        from: 'off',
        mode: 'agent',
        model: 'xy-code/xycode-for-coding',
        protocol: 'openai',
        provider_type: 'xycode',
      },
    });
  });

  it('writes the bound model into the ambient telemetry context', () => {
    xyCodeConfig = {
      providers: {
        xycode: {
          type: 'xycode',
          apiKey: 'test-key',
          baseUrl: 'https://api.example.test/v1',
        },
      },
      models: {
        'xy-code/xycode-for-coding': {
          provider: 'xycode',
          model: 'xycode-for-coding',
          maxContextSize: 1_000_000,
        },
      },
    };

    profile.update({ modelAlias: 'xy-code/xycode-for-coding' });

    expect(ctx.get(ITelemetryService).getContext()).toMatchObject({
      model: 'xy-code/xycode-for-coding',
      provider_type: 'xycode',
      protocol: 'openai',
    });
  });

  it('keeps the alias as ambient model when the bound model does not resolve', () => {
    profile.update({ modelAlias: 'ghost/model' });

    expect(ctx.get(ITelemetryService).getContext()).toMatchObject({
      model: 'ghost/model',
    });
  });

  it('restores the ambient model after a cold resume', async () => {
    xyCodeConfig = {
      providers: {
        xycode: {
          type: 'xycode',
          apiKey: 'test-key',
          baseUrl: 'https://api.example.test/v1',
        },
      },
      models: {
        'xy-code/xycode-for-coding': {
          provider: 'xycode',
          model: 'xycode-for-coding',
          maxContextSize: 1_000_000,
        },
      },
    };
    const resumedRecords: TelemetryRecord[] = [];
    const resumed = createTestAgent(
      { autoConfigure: false, model: model() },
      configServices(() => xyCodeConfig),
      telemetryServices(recordingTelemetry(resumedRecords)),
      wireRecordPersistenceServices(
        new InMemoryWireRecordPersistence([
          { type: 'config.update', agentId: 'main', modelAlias: 'xy-code/xycode-for-coding' },
        ]),
      ),
    );
    try {
      const loopService = resumed.get(IAgentLoopService) as unknown as {
        requestConfigSnapshot(): unknown;
        readonly loop?: Loop;
      };
      const configSnapshots = vi.spyOn(loopService, 'requestConfigSnapshot');
      expect(configSnapshots).not.toHaveBeenCalled();

      await resumed.restorePersisted();

      expect(configSnapshots).toHaveBeenCalledTimes(1);
      expect(resumed.get(ITelemetryService).getContext()).toMatchObject({
        model: 'xy-code/xycode-for-coding',
        provider_type: 'xycode',
        protocol: 'openai',
      });
      const coreLoop = loopService.loop;
      if (coreLoop === undefined) throw new Error('Loop is not started');
      const setRequester = vi.spyOn(coreLoop, 'setRequester');
      const config = resumed.get(IConfigService);

      await config.set('modelOverrides', { temperature: 0.4 });
      expect(setRequester).toHaveBeenCalledTimes(1);
      const firstBase = coreLoop.baseRequester;
      if (firstBase === undefined || !('with' in firstBase)) {
        throw new Error('Expected a full raw requester');
      }
      expect(firstBase).not.toHaveProperty('snapshot');
      expect(contentsOf(firstBase).model?.sampling).toMatchObject({ temperature: 0.4 });

      await config.set('modelOverrides', { temperature: 0.9 });
      await config.set('thinking', { keep: 'all' });
      await config.set('loopControl', { reservedContextSize: 128 });
      expect(setRequester).toHaveBeenCalledTimes(4);

      await config.set('models', {
        'xy-code/xycode-for-coding': {
          provider: 'xycode',
          model: 'xycode-for-coding',
          maxContextSize: 1_000_000,
          maxOutputSize: 4_096,
          capabilities: ['thinking'],
          supportEfforts: ['low', 'high'],
        },
      });
      resumed.get(IProviderCatalogService).resync();
      expect(setRequester).toHaveBeenCalledTimes(5);

      const resumedProfile = resumed.get(IAgentLoopService);
      resumedProfile.setThinking('low');
      expect(setRequester).toHaveBeenCalledTimes(6);
      await resumedProfile.setProfile({
        ...resumedProfile.bindingSnapshot(),
        thinkingLevel: 'high',
      });
      expect(setRequester).toHaveBeenCalledTimes(7);
      expect(contentsOf(firstBase).model?.sampling).toMatchObject({ temperature: 0.4 });
      expect(coreLoop.baseRequester).not.toBe(firstBase);
    } finally {
      await resumed.dispose();
    }
  });

  it('does not infer XYCode capabilities from the provider catalogue', () => {
    xyCodeConfig = {
      providers: {
        xycode: {
          type: 'xycode',
          apiKey: 'test-key',
          baseUrl: 'https://api.example.test/v1',
        },
      },
      models: {
        'xy-code': {
          provider: 'xycode',
          model: 'xy-code',
          maxContextSize: 128_000,
        },
      },
    };

    profile.update({ modelAlias: 'xy-code' });

    expect(profile.getModelCapabilities()).toMatchObject({
      image_in: false,
      video_in: false,
      audio_in: false,
      max_context_tokens: 128_000,
    });
  });

  it('resolves the latest model, system prompt and params on each side request', async () => {
    xyCodeConfig = {
      providers: {
        deepseek: {
          type: 'openai',
          apiKey: 'test-key',
          baseUrl: 'https://api.deepseek.example/v1',
        },
      },
      models: {
        'deepseek/deepseek-v4-flash': {
          provider: 'deepseek',
          model: 'deepseek-v4-flash',
          maxContextSize: 1_000_000,
          maxOutputSize: 384_000,
        },
        'deepseek/deepseek-v4-mini': {
          provider: 'deepseek',
          model: 'deepseek-v4-mini',
          maxContextSize: 1_000_000,
          maxOutputSize: 128_000,
        },
      },
      modelOverrides: { temperature: 0.2 },
    };
    model().script(say('ok'));

    profile.update({
      modelAlias: 'deepseek/deepseek-v4-flash',
      systemPrompt: 'system',
      thinkingLevel: 'off',
    });
    const signal = new AbortController().signal;
    await requester.start();
    const operation = requester.requester;
    profile.update({
      modelAlias: 'deepseek/deepseek-v4-mini',
      systemPrompt: 'changed-system',
    });
    await ctx.get(IConfigService).set('modelOverrides', { temperature: 0.9 });
    const outcome = await operation.generate(
      { content: {}, profile: {} },
      { signal },
    );
    if (outcome.type === 'failed') throw errorFromLlmMessage(outcome.error, outcome.diagnostics);
    if (outcome.type === 'aborted') {
      const message = outcome.reason instanceof Error ? outcome.reason.message : 'The operation was aborted.';
      throw new DOMException(message, 'AbortError');
    }

    expect(model().requests()).toHaveLength(1);
    const [request] = model().requests();
    expect(request!.view.system).toBe('changed-system');
    expect(request!.body).toMatchObject({ model: 'deepseek-v4-mini', max_tokens: 128000, temperature: 0.9 });
  });
});

describe('ConfigState prompt cache hint', () => {
  let ctx: TestAgentContext;
  let profile: IAgentLoopService;
  let xyCodeConfig: TestXYCodeConfig;

  beforeEach(() => {
    xyCodeConfig = {
      providers: {
        xycode: {
          type: 'xycode',
          apiKey: 'test-key',
          baseUrl: 'https://api.example.test/v1',
        },
      },
      models: {
        'xy-code': {
          provider: 'xycode',
          model: 'xy-code',
          maxContextSize: 128_000,
        },
      },
    };
    ctx = createTestAgent(
      configServices(() => xyCodeConfig),
      modelProviderOptionServices({ promptCacheKey: 'session-test' }),
    );
    profile = ctx.get(IAgentLoopService);
  });

  afterEach(async () => {
    try {
      await ctx.expectResumeMatches();
    } finally {
      await ctx.dispose();
    }
  });

  it('uses session id as a provider prompt cache hint without storing it on Agent', () => {
    profile.update({ modelAlias: 'xy-code' });

    const model = ctx.modelResolver.get('xy-code');
    expect(model.protocol).toBe('openai');
    expect(model.providerType).toBe('xycode');
    expect('sessionId' in ctx).toBe(false);
  });
});

describe('ConfigState thinking clamp for always-thinking models', () => {
  let ctx: TestAgentContext;
  let profile: IAgentLoopService;
  let requester: IAgentLoopService;
  let xyCodeConfig: TestXYCodeConfig;
  const model = useTestkitModel();

  beforeEach(() => {
    xyCodeConfig = {
      providers: { xycode: { type: 'xycode', apiKey: 'test-key', baseUrl: 'https://api.example.test/v1' } },
      models: {
        'xy-code/deep': {
          provider: 'xycode',
          model: 'xycode-deep-coder',
          maxContextSize: 128_000,
          capabilities: ['thinking', 'always_thinking', 'tool_use'],
          supportEfforts: ['low', 'high', 'max'],
        },
        'xy-code/toggle': {
          provider: 'xycode',
          model: 'xycode-for-coding',
          maxContextSize: 128_000,
          capabilities: ['thinking'],
        },
        'xy-code/custom': {
          provider: 'xycode',
          model: 'xycode-custom-coder',
          maxContextSize: 128_000,
          capabilities: ['thinking'],
          supportEfforts: ['low', 'medium', 'max'],
          defaultEffort: 'max',
        },
        'xy-code/ultra': {
          provider: 'xycode',
          model: 'xycode-ultra',
          maxContextSize: 128_000,
          capabilities: ['thinking'],
          supportEfforts: ['low', 'high', 'ultra'],
          defaultEffort: 'ultra',
        },
        'xy-code/compatible': {
          provider: 'xycode',
          protocol: 'anthropic',
          model: 'compatible-model',
          maxContextSize: 128_000,
          capabilities: ['thinking', 'always_thinking'],
          supportEfforts: ['max'],
          defaultEffort: 'max',
        } as TestProtocolModelConfig,
      },
    };
    ctx = createTestAgent(
      configServices(() => xyCodeConfig),
      { model: model() },
    );
    profile = ctx.get(IAgentLoopService);
    requester = ctx.get(IAgentLoopService);
  });

  afterEach(async () => {
    try {
      await ctx.expectResumeMatches();
    } finally {
      await ctx.dispose();
    }
  });

  it('clamps thinkingLevel off to the configured effort', () => {
    profile.update({ modelAlias: 'xy-code/deep', thinkingLevel: 'off' });

    expect(profile.data().thinkingLevel).toBe('high');
  });

  it('sends the clamped thinking effort in the per-turn intent after thinking was set off', async () => {
    profile.update({ modelAlias: 'xy-code/deep', thinkingLevel: 'off' });
    model().script(say('ok'));

    await generateOperation(requester, new AbortController().signal);

    expect(model().requests()).toHaveLength(1);
    expect(model().requests()[0]!.body).toMatchObject({ thinking: { type: 'enabled', effort: 'high' } });
  });

  it('keeps thinking off working for toggleable models', () => {
    profile.update({ modelAlias: 'xy-code/toggle', thinkingLevel: 'off' });

    expect(profile.data().thinkingLevel).toBe('off');
  });

  it('resolves an explicit on request to the model default effort', () => {
    profile.update({ modelAlias: 'xy-code/custom', thinkingLevel: 'on' });

    expect(profile.data().thinkingLevel).toBe('max');
  });

  it('re-clamps when switching to an always-on model after thinking was off', () => {
    profile.update({ modelAlias: 'xy-code/toggle', thinkingLevel: 'off' });
    expect(profile.data().thinkingLevel).toBe('off');

    profile.update({ modelAlias: 'xy-code/deep' });
    expect(profile.data().thinkingLevel).toBe('high');
  });

  it('falls back to the target default when a model switch carries an unsupported effort', () => {
    profile.update({ modelAlias: 'xy-code/ultra', thinkingLevel: 'ultra' });

    profile.update({ modelAlias: 'xy-code/custom' });

    expect(profile.data().thinkingLevel).toBe('max');
  });

  it('projects an inherited concrete effort to on when switching to a boolean model', () => {
    profile.update({ modelAlias: 'xy-code/ultra', thinkingLevel: 'ultra' });

    profile.update({ modelAlias: 'xy-code/toggle' });

    expect(profile.data().thinkingLevel).toBe('on');
  });

  it('rejects an unsupported effort explicitly set on the current XYCode model', () => {
    profile.update({ modelAlias: 'xy-code/custom' });

    expect(() => {
      profile.setThinking('ultra');
    }).toThrow(
      'Thinking effort "ultra" is not supported by model "xy-code/custom"',
    );
  });

  it.each([
    [' HIGH ', 'high'],
    ['OFF', 'off'],
  ])('normalizes runtime effort %j to %s before validation', (input, expected) => {
    profile.update({ modelAlias: 'xy-code/ultra' });

    profile.setThinking(input);

    expect(profile.data().thinkingLevel).toBe(expected);
  });

  it('uses the model default when the runtime effort is blank', () => {
    profile.update({ modelAlias: 'xy-code/custom', thinkingLevel: 'low' });

    profile.setThinking('   ');

    expect(profile.data().thinkingLevel).toBe('max');
  });

  it('preserves unlisted efforts with a warning for XYCode-managed Anthropic models', () => {
    profile.update({ modelAlias: 'xy-code/compatible', thinkingLevel: 'max' });

    expect(() => {
      profile.setThinking('high');
    }).not.toThrow();
    expect(profile.data().thinkingLevel).toBe('high');
    expect(ctx.allEvents).toContainEqual({
      type: '[rpc]',
      event: 'warning',
      args: expect.objectContaining({
        code: 'anthropic-thinking-effort-not-listed',
        message:
          'Thinking effort "high" is not listed for model "compatible-model" (known: max). The configured value will be sent unchanged to the Anthropic-compatible backend.',
      }),
    });
  });

  it('clamps off to the model default for always-on models, on any transport', () => {
    profile.update({ modelAlias: 'xy-code/compatible', thinkingLevel: 'max' });

    expect(() => {
      profile.setThinking('off');
    }).not.toThrow();
    expect(profile.data().thinkingLevel).toBe('max');
  });
});

describe('ConfigState.provider applies global XY_CODE_MODEL_* request config', () => {
  let ctx: TestAgentContext | undefined;
  let profile: IAgentLoopService;
  let requester: IAgentLoopService;
  let xyCodeConfig: TestXYCodeConfig;
  const model = useTestkitModel();

  beforeEach(() => {
    xyCodeConfig = {
      providers: { xycode: { type: 'xycode', apiKey: 'test-key', baseUrl: 'https://api.example.test/v1' } },
      models: {
        'xy-code': {
          provider: 'xycode',
          model: 'xy-code',
          maxContextSize: 128_000,
          capabilities: ['thinking'],
        },
        'xy-code-anthropic': {
          provider: 'xycode',
          protocol: 'anthropic',
          model: 'xy-code-anthropic',
          maxContextSize: 128_000,
          capabilities: ['thinking'],
          supportEfforts: ['low', 'high'],
        } as TestProtocolModelConfig,
      },
    };
  });

  afterEach(async () => {
    try {
      await ctx?.expectResumeMatches();
    } finally {
      await ctx?.dispose();
      ctx = undefined;
    }
  });

  function createAgentWithEnv(): void {
    ctx = createTestAgent(
      configServices(() => xyCodeConfig),
      { model: model() },
    );
    profile = ctx.get(IAgentLoopService);
    requester = ctx.get(IAgentLoopService);
  }

  it('injects XY_CODE_MODEL_TEMPERATURE into the per-turn sampling intent (the compaction request also uses)', async () => {
    vi.stubEnv('XY_CODE_MODEL_TEMPERATURE', '0.3');
    createAgentWithEnv();

    profile.update({ modelAlias: 'xy-code' });
    model().script(say('ok'));
    await generateOperation(requester, new AbortController().signal);

    expect(model().requests()).toHaveLength(1);
    expect(model().requests()[0]!.body).toMatchObject({ temperature: 0.3 });
  });

  it('injects XY_CODE_MODEL_THINKING_KEEP into the per-turn thinking intent when thinking is on (so compaction keeps it)', async () => {
    vi.stubEnv('XY_CODE_MODEL_THINKING_KEEP', 'all');
    createAgentWithEnv();

    profile.update({ modelAlias: 'xy-code', thinkingLevel: 'high' });
    model().script(say('ok'));
    await generateOperation(requester, new AbortController().signal);

    expect(model().requests()).toHaveLength(1);
    expect((model().requests()[0]!.body as { thinking?: unknown }).thinking).toEqual({ type: 'enabled', keep: 'all' });
  });

  it('does NOT inject thinking.keep into the per-turn intent when thinking is off', async () => {
    vi.stubEnv('XY_CODE_MODEL_THINKING_KEEP', 'all');
    createAgentWithEnv();

    profile.update({ modelAlias: 'xy-code', thinkingLevel: 'off' });
    model().script(say('ok'));
    await generateOperation(requester, new AbortController().signal);

    expect(model().requests()).toHaveLength(1);
    expect((model().requests()[0]!.body as { thinking?: unknown }).thinking).toEqual({ type: 'disabled' });
  });

  it('injects forced effort through the Anthropic protocol for a XYCode provider', async () => {
    vi.stubEnv('XY_CODE_MODEL_THINKING_EFFORT', 'max');
    createAgentWithEnv();

    profile.update({ modelAlias: 'xy-code-anthropic', thinkingLevel: 'high' });
    expect(profile.data().thinkingLevel).toBe('high');
    expect(profile.resolveModelContext().thinkingLevel).toBe('max');
    const statusEvent = ctx?.allEvents.findLast(
      (event) =>
        event.event === 'agent.status.updated' &&
        (event.args as { thinkingEffort?: unknown } | undefined)?.thinkingEffort !== undefined,
    );
    expect(statusEvent?.args).toMatchObject({
      model: 'xy-code-anthropic',
      thinkingEffort: 'max',
    });

    model().script(say('ok'));
    await generateOperation(requester, new AbortController().signal);

    expect(model().requests()).toHaveLength(1);
    expect(model().requests()[0]!.protocol).toBe('anthropic');
    expect(model().requests()[0]!.body).toMatchObject({ thinking: { type: 'enabled' }, output_config: { effort: 'max' } });
  });
});

async function generateOperation(requester: IAgentLoopService, signal: AbortSignal): Promise<void> {
  await requester.start();
  const outcome = await requester.requester.generate(
    { content: {}, profile: {}, policy: { retry: { maxAttemptsPerStep: 1 } } },
    { signal },
  );
  if (outcome.type === 'failed') throw errorFromLlmMessage(outcome.error, outcome.diagnostics);
  if (outcome.type === 'aborted') {
    const message = outcome.reason instanceof Error ? outcome.reason.message : 'The operation was aborted.';
    throw new DOMException(message, 'AbortError');
  }
}

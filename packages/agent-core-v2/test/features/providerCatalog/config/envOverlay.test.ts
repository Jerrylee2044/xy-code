import { describe, expect, it } from 'vitest';

import { ENV_MODEL_PROVIDER_KEY } from '#/features/providerCatalog/config/configSection';
import { ENV_MODEL_ALIAS_KEY, xyCodeModelEnvOverlay } from '#/features/providerCatalog/config/envOverlay';

type Env = Record<string, string>;

function apply(effective: Record<string, unknown>, env: Env): readonly string[] {
  return xyCodeModelEnvOverlay.apply(effective, (name) => env[name], (_domain, value) => value);
}

describe('xyCodeModelEnvOverlay.apply', () => {
  it('does nothing with no XY_CODE_MODEL_* env', () => {
    const effective: Record<string, unknown> = {};
    expect(apply(effective, {})).toEqual([]);
    expect(effective).toEqual({});
  });

  it('applies only modelOverrides when XY_CODE_MODEL_NAME is unset', () => {
    const effective: Record<string, unknown> = {};
    const changed = apply(effective, {
      XY_CODE_MODEL_TEMPERATURE: '0.7',
      XY_CODE_MODEL_TOP_P: '0.95',
      XY_CODE_MODEL_THINKING_KEEP: 'all',
      XY_CODE_MODEL_MAX_COMPLETION_TOKENS: '8192',
    });
    expect(changed).toEqual(['modelOverrides']);
    expect(effective['modelOverrides']).toEqual({
      temperature: 0.7,
      topP: 0.95,
      thinkingKeep: 'all',
      maxCompletionTokens: 8192,
    });
  });

  it('synthesizes the env model, selects it, and defaults the provider through the registry', () => {
    const effective: Record<string, unknown> = {};
    const changed = apply(effective, { XY_CODE_MODEL_NAME: 'xycode-k2-custom' });
    expect(changed).toEqual(
      expect.arrayContaining(['models', 'providers', 'defaultModel']),
    );
    expect((effective['models'] as Record<string, unknown>)[ENV_MODEL_ALIAS_KEY]).toEqual({
      provider: ENV_MODEL_PROVIDER_KEY,
      model: 'xycode-k2-custom',
      maxContextSize: 262144,
      capabilities: ['image_in', 'thinking'],
    });
    expect((effective['providers'] as Record<string, unknown>)[ENV_MODEL_PROVIDER_KEY]).toEqual({
      type: 'xycode',
      baseUrl: 'https://api.deepseek.com/v1',
    });
    expect(effective['defaultModel']).toBe(ENV_MODEL_ALIAS_KEY);
  });

  it('honors the vendor endpoint env chain for the default baseUrl', () => {
    const effective: Record<string, unknown> = {};
    apply(effective, {
      XY_CODE_MODEL_NAME: 'xycode-k2-custom',
      XY_CODE_BASE_URL: 'https://xycode-proxy.example.test/v1',
    });
    expect((effective['providers'] as Record<string, unknown>)[ENV_MODEL_PROVIDER_KEY]).toEqual({
      type: 'xycode',
      baseUrl: 'https://xycode-proxy.example.test/v1',
    });
  });

  it('keeps an existing env-provider type and baseUrl untouched', () => {
    const effective: Record<string, unknown> = {
      providers: {
        [ENV_MODEL_PROVIDER_KEY]: { type: 'openai', baseUrl: 'https://proxy.example.test/v1' },
      },
    };
    const changed = apply(effective, { XY_CODE_MODEL_NAME: 'my-model' });
    expect(changed).not.toContain('providers');
    expect((effective['providers'] as Record<string, unknown>)[ENV_MODEL_PROVIDER_KEY]).toEqual({
      type: 'openai',
      baseUrl: 'https://proxy.example.test/v1',
    });
  });

  it('parses the optional model fields and validates their shapes', () => {
    const effective: Record<string, unknown> = {};
    apply(effective, {
      XY_CODE_MODEL_NAME: 'my-model',
      XY_CODE_MODEL_MAX_CONTEXT_SIZE: '131072',
      XY_CODE_MODEL_MAX_OUTPUT_SIZE: '4096',
      XY_CODE_MODEL_CAPABILITIES: 'image_in, tool_use',
      XY_CODE_MODEL_DISPLAY_NAME: 'Mine',
      XY_CODE_MODEL_REASONING_KEY: 'reasoning_content',
      XY_CODE_MODEL_ADAPTIVE_THINKING: 'true',
    });
    expect((effective['models'] as Record<string, unknown>)[ENV_MODEL_ALIAS_KEY]).toEqual({
      provider: ENV_MODEL_PROVIDER_KEY,
      model: 'my-model',
      maxContextSize: 131072,
      maxOutputSize: 4096,
      capabilities: ['image_in', 'tool_use'],
      displayName: 'Mine',
      reasoningKey: 'reasoning_content',
      adaptiveThinking: true,
    });

    expect(() => apply({}, { XY_CODE_MODEL_NAME: 'm', XY_CODE_MODEL_MAX_CONTEXT_SIZE: 'abc' })).toThrowError(
      /XY_CODE_MODEL_MAX_CONTEXT_SIZE must be a positive integer/,
    );
    expect(() => apply({}, { XY_CODE_MODEL_TEMPERATURE: 'hot' })).toThrowError(
      /XY_CODE_MODEL_TEMPERATURE must be a number/,
    );
  });
});

describe('xyCodeModelEnvOverlay.strip', () => {
  it('removes the synthesized values on the write path', () => {
    const strip = xyCodeModelEnvOverlay.strip!;
    expect(
      strip('models', { keep: { model: 'a' }, [ENV_MODEL_ALIAS_KEY]: { model: 'b' } }, {}),
    ).toEqual({ keep: { model: 'a' } });
    expect(strip('defaultModel', ENV_MODEL_ALIAS_KEY, { default_model: 'raw-default' })).toBe(
      'raw-default',
    );
    expect(strip('defaultModel', 'other-model', {})).toBe('other-model');
    expect(strip('modelOverrides', { temperature: 1 }, {})).toBeUndefined();
    expect(strip('providers', { p: { type: 'xycode' } }, {})).toEqual({ p: { type: 'xycode' } });
  });
});

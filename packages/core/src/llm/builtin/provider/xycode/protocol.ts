import { hasPassthrough, readToolLifecycleMeta, type Message, type ToolDescription, type ContentPart } from '#/llm/message';
import { providerImagePolicy } from '#/llm/protocol/kit/media';
import { requestIdFromHeader } from '#/llm/protocol/kit/http';
import type { LlmErrorDiagnosticsInput } from '#/llm/protocol/protocol';
import type { LlmModelSpec, ThinkingRequestOptions } from '#/llm/request';
import { llmStatusErrorMessage, type LlmRemoteErrorMessage } from '#/llm/response';
import {
  anthropicProtocol,
  CONTEXT_MANAGEMENT_BETA,
  lowerMessage as lowerAnthropicMessage,
} from '#/llm/builtin/protocol/anthropic/index';
import {
  lowerMessage as lowerOpenAIMessage,
  openAIModelLegality,
  openAIProtocol,
  resolveOpenAIReasoningKey,
  type OpenAINativeMessage,
  type OpenAINativeToolCall,
  type OpenAILowerContext,
} from '#/llm/builtin/protocol/openai/index';
import { openAIMediaConversionPatterns } from '#/llm/builtin/protocol/openai/media-conversion';
import {
  openAIResponsesModelLegality,
  openAIResponsesProtocol,
} from '#/llm/builtin/protocol/openai-responses/index';

import { classifyXYCodeQuotaError } from './errors';
import { normalizeXYCodeToolSchema } from './schema';

export const XY_CODE_DEFAULT_BASE_URL = 'https://api.deepseek.com/v1';

export interface XYCodeThinkingConfig {
  type?: 'enabled' | 'disabled';
  effort?: string;
  keep?: unknown;
  [key: string]: unknown;
}

function isEffectivelyEmptyContent(parts: readonly ContentPart[]): boolean {
  for (const part of parts) {
    if (part.type !== 'text' || hasPassthrough(part.passthrough)) {
      return false;
    }
    if (part.text.trim() !== '') {
      return false;
    }
  }
  return true;
}

function convertXYCodeTool(tool: ToolDescription): Record<string, unknown> {
  if (tool.name.startsWith('$')) {
    return {
      type: 'builtin_function',
      function: { name: tool.name },
    };
  }
  return {
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: normalizeXYCodeToolSchema(tool.parameters),
    },
  };
}

function fillXYCodeMaxOutputTokens(
  model: LlmModelSpec,
  usedTokens: number | undefined,
): number | undefined {
  const window = model.maxContextSize;
  if (window === undefined || window <= 0 || usedTokens === undefined) return undefined;
  return Math.max(1, window - usedTokens);
}

function xyCodeOpenAIThinkingParams(thinking: ThinkingRequestOptions): Record<string, unknown> {
  const config: XYCodeThinkingConfig =
    thinking.effort === 'off'
      ? { type: 'disabled' }
      : thinking.effort === 'on'
        ? { type: 'enabled' }
        : { type: 'enabled', effort: thinking.effort };
  if (thinking.keep !== undefined) {
    config.keep = thinking.keep;
  }
  return { thinking: config };
}

function applyXYCodeMessageExtras(
  message: Message,
  native: OpenAINativeMessage,
): OpenAINativeMessage {
  const record = native as Partial<OpenAINativeMessage> & Record<string, unknown>;
  if (message.role === 'assistant' && message.toolCalls.length > 0) {
    const nonThinkParts = message.content.filter((part) => part.type !== 'think');
    if (isEffectivelyEmptyContent(nonThinkParts)) {
      delete record['content'];
    }
  }
  if (message.role === 'system' && message.tools !== undefined && message.tools.length > 0) {
    record['tools'] = message.tools.map((tool) => convertXYCodeTool(tool));
    if (record['content'] === '') {
      delete record['content'];
    }
  }
  const convertedToolCalls = record['tool_calls'];
  if (message.role === 'assistant' && Array.isArray(convertedToolCalls)) {
    message.toolCalls.forEach((toolCall, index) => {
      if (toolCall.extras === undefined) {
        return;
      }
      const out: (OpenAINativeToolCall & { extras?: unknown }) | undefined =
        convertedToolCalls[index];
      if (out !== undefined) {
        out.extras = toolCall.extras;
      }
    });
  }
  return native;
}

const xyCodeImageMimes = providerImagePolicy('xycode').acceptedMimes;

function withXYCodeErrors(base: {
  readonly decodeError: (error: unknown, source?: 'stream') => LlmRemoteErrorMessage;
}) {
  return (error: unknown, source?: 'stream') =>
    source === 'stream'
      ? base.decodeError(error, source)
      : (classifyXYCodeQuotaError(error) ?? base.decodeError(error, source));
}

function diagnoseXYCodeError({ error, headers }: LlmErrorDiagnosticsInput) {
  const currentHeaders = headers ?? llmStatusErrorMessage(error)?.headers ?? undefined;
  const requestId =
    currentHeaders === undefined ? undefined : requestIdFromHeader('x-trace-id')(currentHeaders);
  return requestId === undefined ? {} : { requestId };
}

export const xyCodeOpenAIProtocol = openAIProtocol.with((base) => ({
  requestId: requestIdFromHeader('x-trace-id'),
  diagnoseError: diagnoseXYCodeError,
  legality: {
    ...openAIModelLegality,
    fillMaxOutputTokens: fillXYCodeMaxOutputTokens,
  },
  patterns: (module) => openAIMediaConversionPatterns(module.options?.toolMessageConversion ?? 'keep_parts'),
  thinking: (thinking) => (thinking === undefined ? undefined : xyCodeOpenAIThinkingParams(thinking)),
  maxOutputTokens: (cap) => ({ max_completion_tokens: cap }),
  tool: convertXYCodeTool,
  message: (message, module) => {
    const ctx: OpenAILowerContext = {
      reasoningKey: resolveOpenAIReasoningKey(
        module.content.messages,
        module.options?.reasoningKey,
        module.options?.detectedReasoningKey,
      ),
      preserveThinking:
        module.model.thinking?.keep === 'all' && module.model.thinking?.effort !== 'off',
      toolMessageConversion: module.options?.toolMessageConversion ?? 'keep_parts',
      passthroughKey: module.passthroughKey,
    };
    const messages = lowerOpenAIMessage(message, ctx).map((native) => applyXYCodeMessageExtras(message, native));
    if (module.model.spec.capability?.dynamically_loaded_tools !== true) return messages;
    const removed = message.content.flatMap((part) => readToolLifecycleMeta(part)?.removed ?? []);
    if (removed.length === 0) return messages;
    return [...messages, { role: 'system', unload_tools: removed } as unknown as OpenAINativeMessage];
  },
  flatten: (native, module) => {
    const { extra_body: extraBody, ...extras } = module.options?.extras ?? {};
    const options = { ...module.options, extras: { ...extras, ...extraBody } };
    return base.flatten(native, { ...module, options });
  },
  decodeError: withXYCodeErrors(base),
}));

export const xyCodeAnthropicProtocol = anthropicProtocol.with((base) => ({
  requestId: requestIdFromHeader('x-trace-id'),
  diagnoseError: diagnoseXYCodeError,
  thinking: (thinking) =>
    thinking === undefined
      ? undefined
      : thinking.effort === 'off'
        ? { thinking: { type: 'disabled' }, betaFeatures: [CONTEXT_MANAGEMENT_BETA] }
        : {
            thinking: { type: 'enabled' },
            output_config: thinking.effort === 'on' ? undefined : { effort: thinking.effort },
            betaFeatures: [CONTEXT_MANAGEMENT_BETA],
          },
  message: (message) => lowerAnthropicMessage(message, xyCodeImageMimes),
  decodeError: withXYCodeErrors(base),
}));

export const xyCodeResponsesProtocol = openAIResponsesProtocol.with((base) => ({
  requestId: requestIdFromHeader('x-trace-id'),
  diagnoseError: diagnoseXYCodeError,
  legality: {
    ...openAIResponsesModelLegality,
    fillMaxOutputTokens: fillXYCodeMaxOutputTokens,
  },
  decodeError: withXYCodeErrors(base),
}));


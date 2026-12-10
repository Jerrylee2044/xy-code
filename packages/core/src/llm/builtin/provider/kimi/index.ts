import type { LlmEndpoint } from '#/llm/request';
import { createRequester } from '#/llm/requester';

import { xyCodeAnthropicFiles, xyCodeFiles } from './files';
import {
  XY_CODE_DEFAULT_BASE_URL,
  xyCodeAnthropicProtocol,
  xyCodeOpenAIProtocol,
  xyCodeResponsesProtocol,
} from './protocol';

export { classifyXYCodeQuotaError } from './errors';
export { XY_CODE_DEFAULT_BASE_URL, xyCodeAnthropicProtocol, xyCodeOpenAIProtocol, xyCodeResponsesProtocol } from './protocol';

const xyCodeEndpoint: LlmEndpoint = {
  defaultBaseUrl: XY_CODE_DEFAULT_BASE_URL,
  files: xyCodeFiles,
};

const xyCodeAnthropicEndpoint: LlmEndpoint = {
  defaultBaseUrl: XY_CODE_DEFAULT_BASE_URL,
  files: xyCodeAnthropicFiles,
};

export const xyCodeRequester = createRequester().with({
  protocol: { base: xyCodeOpenAIProtocol },
  endpoint: xyCodeEndpoint,
});

export const xyCodeAnthropicRequester = createRequester().with({
  protocol: { base: xyCodeAnthropicProtocol, options: { betaApi: true } },
  endpoint: xyCodeAnthropicEndpoint,
});

export const xyCodeResponsesRequester = createRequester().with({
  protocol: { base: xyCodeResponsesProtocol },
  endpoint: xyCodeEndpoint,
});

export const xyCodeRequesters = {
  openai: xyCodeRequester,
  anthropic: xyCodeAnthropicRequester,
  openai_responses: xyCodeResponsesRequester,
} as const;

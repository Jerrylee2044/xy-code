import type { AnthropicOptions, AnthropicRawChunk, AnthropicRawResponse } from '#/llm/builtin/protocol/anthropic/index';
import type { OpenAIOptions, OpenAIRawChunk, OpenAIRawResponse } from '#/llm/builtin/protocol/openai/index';
import type { OpenAIResponsesOptions } from '#/llm/builtin/protocol/openai-responses/index';
import type { DecodeFixture, EncodeFixture, TransportFixture } from '../../harness';

export type XYCodeOpenAIEncodeFixture = EncodeFixture<OpenAIOptions>;
export type XYCodeResponsesEncodeFixture = EncodeFixture<OpenAIResponsesOptions>;
export type XYCodeAnthropicEncodeFixture = EncodeFixture<AnthropicOptions>;
export type XYCodeOpenAIDecodeFixture = DecodeFixture<OpenAIOptions, OpenAIRawResponse, OpenAIRawChunk>;
export type XYCodeOpenAITransportFixture = TransportFixture<OpenAIOptions>;
export type XYCodeResponsesTransportFixture = TransportFixture<OpenAIResponsesOptions>;
export type XYCodeAnthropicTransportFixture = TransportFixture<AnthropicOptions>;

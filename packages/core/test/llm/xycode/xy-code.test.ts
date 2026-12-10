import { describe } from 'vitest';

import {
  xyCodeAnthropicProtocol,
  xyCodeOpenAIProtocol,
  xyCodeResponsesProtocol,
} from '#/llm/builtin/provider/xycode/protocol';

import {
  runDecodeFixtures,
  runEncodeFixtures,
  runTransportFixtures,
} from '../harness';
import { xyCodeOpenAIDecodeFixtures } from './fixtures/decode';
import {
  xyCodeAnthropicEncodeFixtures,
  xyCodeOpenAIEncodeFixtures,
  xyCodeResponsesEncodeFixtures,
} from './fixtures/encode';
import {
  xyCodeAnthropicTransportFixtures,
  xyCodeOpenAITransportFixtures,
  xyCodeResponsesTransportFixtures,
} from './fixtures/transport';

describe('XYCode OpenAI fixtures', () => {
  runEncodeFixtures(xyCodeOpenAIProtocol, xyCodeOpenAIEncodeFixtures);
  runDecodeFixtures(xyCodeOpenAIProtocol, xyCodeOpenAIDecodeFixtures);
  runTransportFixtures(xyCodeOpenAIProtocol, xyCodeOpenAITransportFixtures, 'openai-chat');
});

describe('XYCode Responses fixtures', () => {
  runEncodeFixtures(xyCodeResponsesProtocol, xyCodeResponsesEncodeFixtures);
  runTransportFixtures(xyCodeResponsesProtocol, xyCodeResponsesTransportFixtures, 'openai-responses');
});

describe('XYCode Anthropic fixtures', () => {
  runEncodeFixtures(xyCodeAnthropicProtocol, xyCodeAnthropicEncodeFixtures);
  runTransportFixtures(xyCodeAnthropicProtocol, xyCodeAnthropicTransportFixtures, 'anthropic');
});

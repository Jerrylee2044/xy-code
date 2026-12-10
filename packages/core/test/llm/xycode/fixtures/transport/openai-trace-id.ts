import { testModule } from '../../../harness';
import type { XYCodeOpenAITransportFixture } from '../types';

export default {
  name: 'as a XYCode OpenAI user, I want trace ids preserved from streaming responses',
  module: testModule(),
  endpoint: { baseUrl: 'https://example.test/v1', apiKey: 'test-key' },
  response: {
    headers: { 'x-trace-id': 'trace-openai' },
    sse: {
      events: [{
        id: 'chat-xycode',
        object: 'chat.completion.chunk',
        created: 0,
        model: 'test-model',
        choices: [{ index: 0, delta: { content: 'xycode' }, finish_reason: 'stop' }],
      }],
    },
  },
  expected: {
    url: 'https://example.test/v1/chat/completions',
    body: { stream: true },
    outcome: {
      type: 'done',
      requestId: 'trace-openai',
      message: {
        role: 'assistant',
        content: [{ type: 'text', text: 'xycode' }],
        toolCalls: [],
      },
    },
  },
} satisfies XYCodeOpenAITransportFixture;

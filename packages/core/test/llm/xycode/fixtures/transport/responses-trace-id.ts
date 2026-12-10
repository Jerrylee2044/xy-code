import { testModule } from '../../../harness';
import type { XYCodeResponsesTransportFixture } from '../types';

export default {
  name: 'as a XYCode Responses user, I want trace ids preserved from streaming responses',
  module: testModule(),
  endpoint: { baseUrl: 'https://example.test/v1', apiKey: 'test-key' },
  response: {
    headers: { 'x-trace-id': 'trace-responses' },
    sse: {
      events: [
        { type: 'response.output_text.delta', delta: 'xycode responses' },
        {
          type: 'response.completed',
          response: { id: 'resp-xycode', status: 'completed' },
        },
      ],
    },
  },
  expected: {
    url: 'https://example.test/v1/responses',
    body: { stream: true },
    outcome: {
      type: 'done',
      requestId: 'trace-responses',
      message: {
        role: 'assistant',
        content: [{ type: 'text', text: 'xycode responses' }],
        toolCalls: [],
      },
      messageId: 'resp-xycode',
    },
  },
} satisfies XYCodeResponsesTransportFixture;

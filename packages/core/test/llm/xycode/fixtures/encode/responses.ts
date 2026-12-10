import { TEST_MODEL, testModule } from '../../../harness';
import type { XYCodeResponsesEncodeFixture } from '../types';

export const xyCodeResponsesEncodeFixtures = [{
  name: 'xycode-responses-remaining-output-cap',
  module: testModule({
    model: {
      ...TEST_MODEL,
      spec: {
        ...TEST_MODEL.spec,
        provider: 'xycode',
        name: 'xycode-for-coding',
        maxContextSize: 1000,
      },
    },
    usedTokens: 300,
  }),
  expected: {
    params: {
      model: 'xycode-for-coding',
      input: [{ type: 'message', role: 'user', content: [{ type: 'input_text', text: 'hi' }] }],
      store: false,
      max_output_tokens: 700,
    },
  },
}] satisfies XYCodeResponsesEncodeFixture[];

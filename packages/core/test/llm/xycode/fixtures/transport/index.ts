import anthropicHeic from './anthropic-heic';
import anthropicTraceId from './anthropic-trace-id';
import openAIQuotaError from './openai-quota-error';
import openAITraceId from './openai-trace-id';
import responsesTraceId from './responses-trace-id';

export const xyCodeOpenAITransportFixtures = [openAITraceId, openAIQuotaError];
export const xyCodeResponsesTransportFixtures = [responsesTraceId];
export const xyCodeAnthropicTransportFixtures = [anthropicTraceId, anthropicHeic];

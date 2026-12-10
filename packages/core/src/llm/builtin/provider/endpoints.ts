import type { LlmEndpointDeclaration } from '#/llm/endpoint';
import { XY_CODE_DEFAULT_BASE_URL } from '#/llm/builtin/provider/xycode/protocol';

export const openAIEndpoint: LlmEndpointDeclaration = {
  apiKeyEnv: 'OPENAI_API_KEY',
  baseUrlEnv: 'OPENAI_BASE_URL',
};

export const anthropicEndpoint: LlmEndpointDeclaration = {
  apiKeyEnv: 'ANTHROPIC_API_KEY',
  baseUrlEnv: 'ANTHROPIC_BASE_URL',
};

export const geminiEndpoint: LlmEndpointDeclaration = {
  apiKeyEnv: 'GOOGLE_API_KEY',
  baseUrlEnv: 'GOOGLE_GEMINI_BASE_URL',
};

export const vertexEndpoint: LlmEndpointDeclaration = {
  apiKeyEnv: 'VERTEXAI_API_KEY',
  baseUrlEnv: 'GOOGLE_VERTEX_BASE_URL',
};

export const bedrockEndpoint: LlmEndpointDeclaration = {
  apiKeyEnv: 'AWS_BEARER_TOKEN_BEDROCK',
  baseUrlEnv: 'AWS_BEDROCK_BASE_URL',
};

export const XY_CODE_API_KEY_ENV = 'XY_CODE_API_KEY';
export const XY_CODE_BASE_URL_ENV = 'XY_CODE_BASE_URL';

export const xyCodeEndpoint: LlmEndpointDeclaration = {
  apiKeyEnv: XY_CODE_API_KEY_ENV,
  baseUrlEnv: XY_CODE_BASE_URL_ENV,
  defaultBaseUrl: XY_CODE_DEFAULT_BASE_URL,
};

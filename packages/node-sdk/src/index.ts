import '@xy-code/agent-core-v2';

export * from '#/lite';

export { SECONDARY_DERIVED_MODEL_ALIAS } from '#/config/index';
export type { XYCodeHarnessRuntimeOptions } from '#/xy-code-harness';
export {
  createXYCodeHarness,
  SDKRpcClientV2,
  type SDKRpcClientV2Options,
} from '#/sdk-rpc-client-v2';
export {
  createXYCodeConfigRpc,
  XYCodeConfigRpcClient,
  type XYCodeConfigRpc,
  type XYCodeConfigValidationIssue,
  type XYCodeConfigValidationPathSegment,
  type ResolveXYCodeConfigPathInput,
  type ValidateXYCodeConfigTomlInput,
} from '#/config-rpc';
export { XYCodeForCodingProvider } from '#/xy-code-model-provider';
export type { XYCodeForCodingProviderOptions } from '#/xy-code-model-provider';

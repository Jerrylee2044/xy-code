declare const __XY_CODE_VERSION__: string | undefined;
declare const __XY_CODE_CHANNEL__: string | undefined;
declare const __XY_CODE_COMMIT__: string | undefined;
declare const __XY_CODE_BUILD_TARGET__: string | undefined;

export interface XYCodeBuildInfo {
  readonly version?: string;
  readonly channel?: string;
  readonly commit?: string;
  readonly buildTarget?: string;
}

function optionalBuildString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export const XY_CODE_BUILD_INFO: XYCodeBuildInfo = {
  version:
    typeof __XY_CODE_VERSION__ === 'string'
      ? optionalBuildString(__XY_CODE_VERSION__)
      : undefined,
  channel:
    typeof __XY_CODE_CHANNEL__ === 'string'
      ? optionalBuildString(__XY_CODE_CHANNEL__)
      : undefined,
  commit:
    typeof __XY_CODE_COMMIT__ === 'string'
      ? optionalBuildString(__XY_CODE_COMMIT__)
      : undefined,
  buildTarget:
    typeof __XY_CODE_BUILD_TARGET__ === 'string'
      ? optionalBuildString(__XY_CODE_BUILD_TARGET__)
      : undefined,
};

declare const __XY_CODE_BUILT_IN_CATALOG__: string | undefined;

export const BUILT_IN_MODELS_DEV_JSON: string | undefined =
  typeof __XY_CODE_BUILT_IN_CATALOG__ === 'string'
    ? __XY_CODE_BUILT_IN_CATALOG__
    : undefined;

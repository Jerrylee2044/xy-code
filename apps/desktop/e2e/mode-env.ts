export function playwrightEnv(headless: boolean, env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const { XY_CODE_E2E_HEADED: _headed, XY_CODE_E2E_HEADLESS: _headless, ...rest } = env;
  return headless ? { ...rest, XY_CODE_E2E_HEADLESS: '1' } : rest;
}

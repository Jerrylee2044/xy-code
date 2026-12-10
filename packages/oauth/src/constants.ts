import type { OAuthFlowConfig } from './types';

export const DEFAULT_XY_CODE_OAUTH_HOST = 'https://auth.xycode.com';

function envOverride(key: string): string | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.[key];
}

export const XY_CODE_FLOW_CONFIG: OAuthFlowConfig = {
  name: 'xy-code',
  oauthHost:
    envOverride('XY_CODE_OAUTH_HOST') ??
    envOverride('XY_CODE_OAUTH_HOST') ??
    DEFAULT_XY_CODE_OAUTH_HOST,
  clientId: '17e5f671-d194-4dfb-9706-5516cb48c098',
};

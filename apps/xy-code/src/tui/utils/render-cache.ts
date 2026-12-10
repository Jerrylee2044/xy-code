let enabled = process.env['XY_CODE_TUI_NO_RENDER_CACHE'] !== '1';

export function isRenderCacheEnabled(): boolean {
  return enabled;
}

export function setRenderCacheEnabled(value: boolean): void {
  enabled = value;
}

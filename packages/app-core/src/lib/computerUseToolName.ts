const COMPUTER_USE_TOOL_NAME = /^mcp__(?:xycode-cu|plugin-xycode-cu_mac|plugin-xycode-cu-win_win)__(.+)$/;

export function computerUseToolName(name: string): string | undefined {
  return COMPUTER_USE_TOOL_NAME.exec(name)?.[1];
}

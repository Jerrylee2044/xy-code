import {
  summarizeActivity as summarizeActivityBase,
  summarizeLive as summarizeLiveBase,
  type ActivitySummary,
  type ActivitySummaryItem,
  type LiveSummary,
} from '@xy-code/app-core/lib';
import type { ToolCall } from '@xy-code/app-core/client/types';
import type { Translator } from '@xy-code/app-core/contracts';
import { browserClauseProvider } from '../chat/tool-calls/browserActivity';
import type { BrowserToolContext } from '../chat/tool-calls/browserToolPresentation';

export type {
  ActivitySummary,
  ActivitySummaryItem,
  ActivitySummaryTool,
  LiveSummary,
  SummaryClause,
  SummaryFragment,
  SummaryTone,
} from '@xy-code/app-core/lib';

export interface ActivityBrowserOptions {
  contextOf?: (tool: ToolCall) => BrowserToolContext | undefined;
  recovered?: ReadonlySet<object>;
}

export function summarizeActivity(
  t: Translator,
  items: ActivitySummaryItem[],
  opts: { durationMs?: number; browser?: ActivityBrowserOptions } = {},
): ActivitySummary {
  return summarizeActivityBase(t, items, { durationMs: opts.durationMs, providers: [browserClauseProvider(t, opts.browser)] });
}

export function summarizeLive(
  t: Translator,
  items: ActivitySummaryItem[],
  current: ActivitySummaryItem | null,
  browser?: ActivityBrowserOptions,
): LiveSummary {
  return summarizeLiveBase(t, items, current, [browserClauseProvider(t, browser)]);
}

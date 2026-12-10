import type { ToolInputDisplay } from '@xy-code/agent-core-v2/tool/toolInputDisplay';

import type { NormalizedContentPart } from './content-part.js';

export interface NormalizedMessage {
  readonly role: 'user' | 'assistant' | 'tool';
  readonly content: readonly NormalizedContentPart[];
  readonly toolCalls: ReadonlyArray<{
    readonly type: 'function';
    readonly id: string;
    readonly function: { readonly name: string; readonly arguments: string };
  }>;
  readonly toolCallId?: string;
  readonly toolCallDisplays?: Record<string, ToolInputDisplay>;
}

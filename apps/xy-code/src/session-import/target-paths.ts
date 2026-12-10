import { join } from 'node:path';

export const targetSessionsDir = (tgt: string): string => join(tgt, 'sessions');
export const targetSessionIndex = (tgt: string): string => join(tgt, 'session_index.jsonl');

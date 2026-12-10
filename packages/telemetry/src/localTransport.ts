import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { EnrichedTelemetryEvent, TelemetryTransport } from './types';

export const LOCAL_TELEMETRY_DIR = 'telemetry';

function dayStamp(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

export class LocalTransport implements TelemetryTransport {
  private readonly dir: string;
  private readonly now: () => number;

  constructor(options: { readonly homeDir: string; readonly now?: () => number }) {
    this.dir = join(options.homeDir, LOCAL_TELEMETRY_DIR);
    this.now = options.now ?? Date.now;
  }

  async send(events: readonly EnrichedTelemetryEvent[]): Promise<void> {
    this.saveToDisk(events);
  }

  saveToDisk(events: readonly EnrichedTelemetryEvent[]): void {
    if (events.length === 0) return;
    mkdirSync(this.dir, { recursive: true, mode: 0o700 });
    const path = join(this.dir, `events-${dayStamp(this.now())}.jsonl`);
    const text = events.map((event) => JSON.stringify(event)).join('\n') + '\n';
    writeFileSync(path, text, { encoding: 'utf-8', mode: 0o600, flag: 'a' });
    try {
      chmodSync(path, 0o600);
    } catch {}
  }

  async retryDiskEvents(): Promise<void> {}
}

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useKimiWebClient } from '@moonshot-ai/app-client/client';
import { formatTokens } from '@moonshot-ai/app-core/lib';
import { Icon } from '@moonshot-ai/app-ui';
import { useSessionServerStats } from '../../composables/useSessionServerStats';

const props = defineProps<{ sessionId?: string }>();
const { t } = useI18n();
const client = useKimiWebClient();
const { stats: serverStats } = useSessionServerStats(() => props.sessionId);

function formatCacheHitPercent(cacheRead: number, prompt: number): string | null {
  if (prompt <= 0) return null;
  if (cacheRead >= prompt) return '100';
  const percent = (cacheRead / prompt) * 100;
  if (Math.round(percent) < 100) return String(Math.round(percent));
  for (let places = 1; places <= 6; places += 1) {
    const text = percent.toFixed(places);
    if (Number(text) < 100) return text;
  }
  return '99.999999';
}

function formatCacheWritePercent(write: number, prompt: number): string | null {
  if (prompt <= 0 || write <= 0) return null;
  return ((write / prompt) * 100).toFixed(2);
}

function formatTps(output: number, streamMs: number): string | undefined {
  return streamMs > 0 ? (output / (streamMs / 1000)).toFixed(1) : undefined;
}

const stats = computed(() => {
  const fromServer = serverStats.value;
  if (fromServer !== null) {
    const usage = fromServer.usage;
    const inputOther = usage?.input_other ?? 0;
    const cacheRead = usage?.input_cache_read ?? 0;
    const cacheCreation = usage?.input_cache_creation ?? 0;
    const output = usage?.output ?? 0;
    const inputTotal = inputOther + cacheRead + cacheCreation;
    const streamMs = fromServer.stream_ms ?? 0;
    return {
      rounds: fromServer.rounds,
      steps: fromServer.steps,
      tps: formatTps(output, streamMs),
      total: inputTotal + output,
      cacheHit: formatCacheHitPercent(cacheRead, inputTotal),
      cachePercent: inputTotal > 0 ? Math.min(100, (cacheRead / inputTotal) * 100) : undefined,
      cacheWrite: formatCacheWritePercent(cacheCreation, inputTotal),
      cacheDetail: {
        read: formatTokens(cacheRead),
        input: formatTokens(inputOther),
        write: formatTokens(cacheCreation),
      },
    };
  }
  if (props.sessionId === undefined || props.sessionId !== client.activeSessionId.value) return null;
  const turns = client.turns.value;
  let rounds = 0;
  let steps = 0;
  let inputOther = 0;
  let cacheRead = 0;
  let cacheCreation = 0;
  let output = 0;
  let streamMs = 0;
  for (const turn of turns) {
    if (turn.role === 'user') rounds += 1;
    if (turn.stepCount !== undefined || turn.usage !== undefined) {
      steps += turn.stepCount ?? 0;
      streamMs += turn.streamMs ?? 0;
      if (turn.usage !== undefined) {
        inputOther += turn.usage.input_other;
        cacheRead += turn.usage.input_cache_read;
        cacheCreation += turn.usage.input_cache_creation;
        output += turn.usage.output;
      }
      continue;
    }
    for (const block of turn.blocks ?? []) {
      for (const debug of block.debug ?? []) {
        steps += 1;
        const usage = debug.usage;
        if (usage !== undefined) {
          inputOther += usage.input_other;
          cacheRead += usage.input_cache_read;
          cacheCreation += usage.input_cache_creation;
          output += usage.output;
        }
        if (debug.timing?.stream_ms !== undefined) streamMs += debug.timing.stream_ms;
      }
    }
  }
  if (steps === 0) return null;
  const inputTotal = inputOther + cacheRead + cacheCreation;
  return {
    rounds,
    steps,
    tps: formatTps(output, streamMs),
    total: inputTotal + output,
    cacheHit: formatCacheHitPercent(cacheRead, inputTotal),
    cachePercent: inputTotal > 0 ? Math.min(100, (cacheRead / inputTotal) * 100) : undefined,
    cacheWrite: formatCacheWritePercent(cacheCreation, inputTotal),
    cacheDetail: {
      read: formatTokens(cacheRead),
      input: formatTokens(inputOther),
      write: formatTokens(cacheCreation),
    },
  };
});
</script>

<template>
  <section v-if="stats !== null" class="si-stats" :aria-label="t('inspector.stats.title')">
    <div class="ss-grid">
      <div class="ss-tile">
        <span class="ss-icon"><Icon name="histogram" size="sm" /></span>
        <span class="ss-content">
          <span class="ss-label">{{ t('inspector.stats.roundsLabel') }}</span>
          <span class="ss-value">
            {{ t('inspector.stats.roundsValue', { n: stats.rounds }) }}<span class="ss-sep">·</span>{{ t('inspector.stats.stepsValue', { n: stats.steps }) }}
          </span>
        </span>
      </div>
      <div v-if="stats.tps !== undefined" class="ss-tile">
        <span class="ss-icon ss-icon--speed"><Icon name="bolt" size="sm" /></span>
        <span class="ss-content">
          <span class="ss-label">{{ t('inspector.stats.speedLabel') }}</span>
          <span class="ss-value">{{ t('inspector.stats.speedValue', { n: stats.tps }) }}</span>
        </span>
      </div>
      <div class="ss-tile">
        <span class="ss-icon ss-icon--tokens"><Icon name="ft-database" size="sm" /></span>
        <span class="ss-content">
          <span class="ss-label">{{ t('inspector.stats.tokensLabel') }}</span>
          <span class="ss-value">{{ t('inspector.stats.tokensValue', { n: formatTokens(stats.total) }) }}</span>
        </span>
      </div>
      <div
        v-if="stats.cacheHit !== null"
        class="ss-tile ss-tile--cache"
        :title="t('inspector.stats.cacheDetail', stats.cacheDetail)"
      >
        <span class="ss-icon ss-icon--cache"><Icon name="sparkles" size="sm" /></span>
        <span class="ss-content">
          <span class="ss-label">
            {{ t('inspector.stats.cacheLabel') }}<template v-if="stats.cacheWrite !== null"> · {{ t('inspector.stats.cacheWrite', { pct: stats.cacheWrite }) }}</template>
          </span>
          <span class="ss-value">{{ stats.cacheHit }}<span class="ss-unit">%</span></span>
          <span class="ss-bar" aria-hidden="true">
            <span class="ss-bar-fill" :style="{ width: `${stats.cachePercent ?? 0}%` }" />
          </span>
        </span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.si-stats {
  padding: var(--space-3) var(--space-3) 0;
  border-top: var(--p-hairline) solid var(--color-line);
}
.ss-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-2);
}
.ss-tile {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-1-5) var(--space-2);
  border: var(--p-hairline) solid var(--color-line);
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--color-surface-raised) 45%, transparent);
}
.ss-tile--cache {
  cursor: default;
}
.ss-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 20px;
  height: 20px;
  border-radius: var(--radius-sm);
  background: var(--color-hover);
  color: var(--color-text-muted);
}
.ss-content {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.ss-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-2xs);
  color: var(--color-text-muted);
}
.ss-value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}
.ss-sep {
  margin: 0 2px;
  color: var(--color-text-faint);
}
.ss-unit {
  margin-left: 1px;
  font-size: var(--text-2xs);
  color: var(--color-text-muted);
}
.ss-bar {
  display: block;
  height: 3px;
  margin-top: 2px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-text) 12%, transparent);
}
.ss-bar-fill {
  display: block;
  min-width: 2px;
  height: 100%;
  border-radius: inherit;
  background: var(--color-success, #1a7f37);
}
.ss-icon--speed { color: var(--color-warning); }
.ss-icon--tokens { color: var(--color-info); }
.ss-icon--cache { color: var(--color-success); }
</style>

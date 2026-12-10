<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Icon, SegmentedControl, Spinner } from '@xy-code/app-ui';
import type {
  DeepSeekAccountActionResult,
  DeepSeekAccountDetails,
  DeepSeekAccountStatus,
  DeepSeekAccountWallet,
  DeepSeekUsage,
  DeepSeekUsageRange,
} from '../../../shared/deepseek-account';

type DeepSeekAccountClient = {
  status: () => Promise<DeepSeekAccountStatus>;
  details: () => Promise<DeepSeekAccountDetails | null>;
  usage: (range: DeepSeekUsageRange) => Promise<DeepSeekUsage | null>;
  connect: () => Promise<DeepSeekAccountActionResult>;
  login: () => Promise<DeepSeekAccountActionResult>;
  cancelLogin: () => Promise<void>;
  disconnect: () => Promise<DeepSeekAccountActionResult>;
};

function client(): DeepSeekAccountClient | undefined {
  return (window as unknown as { xyCodeDesktop?: { deepseekAccount?: DeepSeekAccountClient } }).xyCodeDesktop
    ?.deepseekAccount;
}

const { t } = useI18n();
const status = ref<DeepSeekAccountStatus | null>(null);
const busy = ref(false);
const awaitingBrowser = ref(false);
const message = ref<string | null>(null);
const failed = ref(false);
const signedIn = computed(() => status.value?.connected === true);
const details = ref<DeepSeekAccountDetails | null>(null);
const detailsLoading = ref(false);
const detailsFailed = ref(false);
const range = ref<DeepSeekUsageRange>('last30Days');
const usage = ref<DeepSeekUsage | null>(null);
const usageLoading = ref(false);
const usageFailed = ref(false);
const rangeOptions = computed(() => [
  { value: 'last7Days' as const, label: t('settings.deepseekAccount.range7') },
  { value: 'last30Days' as const, label: t('settings.deepseekAccount.range30') },
  { value: 'thisMonth' as const, label: t('settings.deepseekAccount.rangeMonth') },
]);
const bars = computed(() => {
  const points = usage.value?.daily ?? [];
  const max = Math.max(1, ...points.map((point) => point.cost));
  return points.map((point) => ({ ...point, percent: (point.cost / max) * 100 }));
});
const axisLabels = computed(() => {
  const points = usage.value?.daily ?? [];
  if (points.length === 0) return [];
  const pick = [points[0], points[Math.floor((points.length - 1) / 2)], points[points.length - 1]];
  return pick.map((point) => (point === undefined ? '' : dateLabel(point.time)));
});

function currencySymbol(currency: string): string {
  return currency === 'CNY' ? '¥' : currency === 'USD' ? '$' : `${currency} `;
}

function walletText(wallet: DeepSeekAccountWallet): string {
  return `${currencySymbol(wallet.currency)}${wallet.amount.toFixed(2)}`;
}

function moneyText(amount: number, currency: string): string {
  return `${currencySymbol(currency)}${amount.toFixed(2)}`;
}

function countText(value: number): string {
  return value.toLocaleString('zh-CN');
}

function dateLabel(time: number): string {
  const date = new Date(time * 1000);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function barTitle(time: number, cost: number): string {
  return `${dateLabel(time)} ${moneyText(cost, usage.value?.currency ?? 'CNY')}`;
}

function openTopUp(): void {
  const bridge = (window as unknown as { xyCodeDesktop?: { openExternal?: (url: string) => Promise<void> } })
    .xyCodeDesktop;
  void bridge?.openExternal?.('https://platform.deepseek.com/top_up');
}

async function loadDetails(): Promise<void> {
  const api = client();
  if (api === undefined || status.value?.connected !== true) {
    details.value = null;
    return;
  }
  detailsLoading.value = true;
  detailsFailed.value = false;
  try {
    const value = await api.details();
    details.value = value;
    detailsFailed.value = value === null;
  } catch {
    details.value = null;
    detailsFailed.value = true;
  } finally {
    detailsLoading.value = false;
  }
}

async function loadUsage(): Promise<void> {
  const api = client();
  if (api === undefined || status.value?.connected !== true) {
    usage.value = null;
    return;
  }
  usageLoading.value = true;
  usageFailed.value = false;
  try {
    const value = await api.usage(range.value);
    usage.value = value;
    usageFailed.value = value === null;
  } catch {
    usage.value = null;
    usageFailed.value = true;
  } finally {
    usageLoading.value = false;
  }
}

async function refresh(): Promise<void> {
  const api = client();
  if (api === undefined) return;
  status.value = await api.status();
  if (status.value.connected) {
    await Promise.all([loadDetails(), loadUsage()]);
  } else {
    details.value = null;
    usage.value = null;
  }
}

watch(range, () => {
  void loadUsage();
});

onMounted(() => {
  void refresh();
});

function failureMessage(result: DeepSeekAccountActionResult): string | null {
  if (result.ok || result.reason === 'cancelled' || result.reason === 'in-progress') return null;
  if (result.reason === 'dsh-signed-out') return t('settings.deepseekAccount.dshSignedOut');
  if (result.reason === 'timeout') return t('settings.deepseekAccount.timeout');
  return t('settings.deepseekAccount.loginFailed');
}

async function login(): Promise<void> {
  const api = client();
  if (api === undefined || busy.value) return;
  busy.value = true;
  awaitingBrowser.value = true;
  message.value = null;
  failed.value = false;
  try {
    const result = await api.login();
    status.value = result.status;
    if (result.status.connected) await Promise.all([loadDetails(), loadUsage()]);
    else {
      details.value = null;
      usage.value = null;
    }
    const text = failureMessage(result);
    if (text !== null) {
      failed.value = true;
      message.value = text;
    }
  } finally {
    busy.value = false;
    awaitingBrowser.value = false;
  }
}

async function cancelLogin(): Promise<void> {
  const api = client();
  if (api === undefined) return;
  await api.cancelLogin();
}

async function syncFromHarness(): Promise<void> {
  const api = client();
  if (api === undefined || busy.value) return;
  busy.value = true;
  message.value = null;
  failed.value = false;
  try {
    const result = await api.connect();
    status.value = result.status;
    if (result.status.connected) await Promise.all([loadDetails(), loadUsage()]);
    else {
      details.value = null;
      usage.value = null;
    }
    const text = failureMessage(result);
    if (text !== null) {
      failed.value = true;
      message.value = text;
    }
  } finally {
    busy.value = false;
  }
}

async function disconnect(): Promise<void> {
  const api = client();
  if (api === undefined || busy.value) return;
  busy.value = true;
  message.value = null;
  failed.value = false;
  try {
    const result = await api.disconnect();
    status.value = result.status;
    details.value = null;
    usage.value = null;
    detailsFailed.value = false;
    usageFailed.value = false;
    if (!result.ok) {
      failed.value = true;
      message.value = t('settings.deepseekAccount.loginFailed');
    }
  } finally {
    busy.value = false;
  }
}

function onRangeChange(value: string): void {
  if (value === 'last7Days' || value === 'last30Days' || value === 'thisMonth') range.value = value;
}

function openHarness(): void {
  const bridge = (window as unknown as { xyCodeDesktop?: { openExternal?: (url: string) => Promise<void> } })
    .xyCodeDesktop;
  void bridge?.openExternal?.('http://127.0.0.1:3081');
}
</script>

<template>
  <section class="sec">
    <h3 class="sec-title">{{ t('settings.deepseekAccount.title') }}</h3>
    <div class="settings-group settings-group-divided">
      <div class="ds-row">
        <span class="ds-main">
          <span class="ds-label">
            <Icon name="user" size="sm" />
            {{ t('settings.deepseekAccount.accountLabel') }}
          </span>
          <span class="ds-hint">{{ t('settings.deepseekAccount.hint') }}</span>
        </span>
        <span v-if="status === null" class="ds-state"><Spinner size="sm" /></span>
        <span v-else class="ds-state" :class="{ 'ds-state--on': signedIn }">
          {{ signedIn ? t('settings.deepseekAccount.connected') : t('settings.deepseekAccount.disconnected') }}
        </span>
      </div>

      <div v-if="signedIn" class="ds-account-row">
        <div v-if="detailsLoading" class="ds-details-state">
          <Spinner size="sm" />
          <span>{{ t('settings.deepseekAccount.loadingDetails') }}</span>
        </div>
        <template v-else-if="details !== null">
          <Icon name="user" size="sm" />
          <span class="ds-account-name">{{ details.name ?? details.email ?? t('settings.deepseekAccount.accountLabel') }}</span>
          <span v-if="details.name !== null && details.email !== null" class="ds-account-email">{{ details.email }}</span>
        </template>
        <div v-else-if="detailsFailed" class="ds-details-state ds-details-state--error">
          {{ t('settings.deepseekAccount.detailsFailed') }}
        </div>
      </div>

      <div class="ds-row ds-row--actions">
        <template v-if="awaitingBrowser">
          <span class="ds-waiting"><Spinner size="sm" />{{ t('settings.deepseekAccount.waitingBrowser') }}</span>
          <Button variant="secondary" size="sm" @click="cancelLogin">
            {{ t('settings.deepseekAccount.cancel') }}
          </Button>
        </template>
        <template v-else-if="signedIn">
          <Button variant="secondary" size="sm" :disabled="busy" @click="login">
            {{ t('settings.deepseekAccount.relogin') }}
          </Button>
          <Button variant="danger" size="sm" :disabled="busy" @click="disconnect">
            {{ t('settings.deepseekAccount.logout') }}
          </Button>
        </template>
        <template v-else>
          <Button variant="primary" size="sm" :disabled="busy || status === null" @click="login">
            {{ busy ? t('settings.deepseekAccount.connecting') : t('settings.deepseekAccount.login') }}
          </Button>
          <Button
            v-if="status?.dshSignedIn === true"
            variant="secondary"
            size="sm"
            :disabled="busy"
            @click="syncFromHarness"
          >
            {{ t('settings.deepseekAccount.fromHarness') }}
          </Button>
        </template>
      </div>
    </div>

    <section v-if="signedIn" class="ds-usage">
      <div class="ds-usage-head">
        <div class="ds-usage-heading">
          <span class="ds-usage-title">{{ t('settings.deepseekAccount.usageTitle') }}</span>
          <span class="ds-usage-hint">{{ t('settings.deepseekAccount.usageHint') }}</span>
        </div>
        <Button v-if="details?.balance !== null && details?.balance !== undefined" variant="secondary" size="sm" @click="openTopUp">
          {{ t('settings.deepseekAccount.topUp') }}
        </Button>
      </div>

      <div v-if="details !== null && (details.balance !== null || details.totalCost !== null)" class="ds-balance-grid">
        <div v-if="details.balance !== null" class="ds-balance-card">
          <span class="ds-balance-label">{{ t('settings.deepseekAccount.balance') }}</span>
          <span class="ds-balance-value">
            {{ walletText(details.balance) }}<span class="ds-currency">{{ details.balance.currency }}</span>
          </span>
        </div>
        <div v-if="details.totalCost !== null" class="ds-balance-card">
          <span class="ds-balance-label">{{ t('settings.deepseekAccount.totalCostLabel') }}</span>
          <span class="ds-balance-value">
            {{ walletText(details.totalCost) }}<span class="ds-currency">{{ details.totalCost.currency }}</span>
          </span>
        </div>
      </div>

      <div class="ds-range-row">
        <SegmentedControl :model-value="range" :options="rangeOptions" @update:model-value="onRangeChange" />
      </div>

      <div v-if="usageLoading" class="ds-usage-state">
        <Spinner size="sm" />
        <span>{{ t('settings.deepseekAccount.loadingUsage') }}</span>
      </div>
      <template v-else-if="usage !== null">
        <div class="ds-metric-grid">
          <div class="ds-metric">
            <span class="ds-metric-label">{{ t('settings.deepseekAccount.cost') }}</span>
            <span class="ds-metric-value">{{ moneyText(usage.cost, usage.currency) }}</span>
          </div>
          <div class="ds-metric">
            <span class="ds-metric-label">{{ t('settings.deepseekAccount.requests') }}</span>
            <span class="ds-metric-value">{{ countText(usage.requests) }}<span class="ds-unit">{{ t('settings.deepseekAccount.times') }}</span></span>
          </div>
          <div class="ds-metric">
            <span class="ds-metric-label">{{ t('settings.deepseekAccount.tokens') }}</span>
            <span class="ds-metric-value">{{ countText(usage.tokens) }}</span>
          </div>
        </div>
        <div class="ds-chart">
          <div class="ds-chart-title">{{ t('settings.deepseekAccount.dailyCost') }} ({{ usage.currency }})</div>
          <div class="ds-bars">
            <span
              v-for="bar in bars"
              :key="bar.time"
              class="ds-bar"
              :style="{ height: `${bar.percent}%` }"
              :title="barTitle(bar.time, bar.cost)"
            />
          </div>
          <div class="ds-axis">
            <span v-for="(label, index) in axisLabels" :key="index">{{ label }}</span>
          </div>
        </div>
      </template>
      <div v-else-if="usageFailed" class="ds-usage-state ds-usage-state--error">
        {{ t('settings.deepseekAccount.usageFailed') }}
      </div>
    </section>

    <p v-if="message !== null" class="ds-message" :class="{ 'ds-message--error': failed }">{{ message }}</p>
    <p v-else-if="!signedIn && status?.dshSignedIn !== true" class="ds-message">
      {{ t('settings.deepseekAccount.dshSignedOut') }}
      <Button variant="ghost" size="xs" @click="openHarness">{{ t('settings.deepseekAccount.openHarness') }}</Button>
    </p>
  </section>
</template>

<style scoped>
.ds-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-3);
}
.ds-row--actions {
  justify-content: flex-end;
  border-top: var(--p-hairline) solid var(--color-line);
}
.ds-main {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}
.ds-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text);
}
.ds-hint {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-state {
  flex: none;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-state--on {
  color: var(--color-success, #1a7f37);
}
.ds-waiting {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-message {
  margin: var(--space-2) 0 0;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-message--error {
  color: var(--color-danger);
}
.ds-account-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-2) var(--space-3);
  border-top: var(--p-hairline) solid var(--color-line);
  font-size: var(--text-sm);
}
.ds-account-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: var(--weight-medium);
  color: var(--color-text);
}
.ds-account-email {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-details-state {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-details-state--error {
  color: var(--color-danger);
}
.ds-usage {
  margin-top: var(--space-4);
}
.ds-usage-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}
.ds-usage-heading {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.ds-usage-title {
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
}
.ds-usage-hint {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-balance-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin-top: var(--space-3);
}
.ds-balance-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3) var(--space-4);
  border: var(--p-hairline) solid var(--color-line);
  border-radius: var(--radius-md, 8px);
  background: color-mix(in srgb, var(--color-surface-raised) 45%, transparent);
}
.ds-balance-label {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-balance-value {
  font-size: var(--text-xl);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
  line-height: var(--leading-tight);
}
.ds-currency {
  margin-left: var(--space-2);
  font-size: var(--text-xs);
  font-weight: var(--weight-regular);
  color: var(--color-text-muted);
}
.ds-range-row {
  display: flex;
  align-items: center;
  margin-top: var(--space-3);
}
.ds-metric-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
  margin-top: var(--space-3);
}
.ds-metric {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
  padding: var(--space-2) var(--space-3);
  border: var(--p-hairline) solid var(--color-line);
  border-radius: var(--radius-md, 8px);
  background: color-mix(in srgb, var(--color-surface-raised) 45%, transparent);
}
.ds-metric-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-metric-value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}
.ds-unit {
  margin-left: var(--space-1);
  font-size: var(--text-xs);
  font-weight: var(--weight-regular);
  color: var(--color-text-muted);
}
.ds-chart {
  margin-top: var(--space-3);
}
.ds-chart-title {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-bars {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 88px;
  margin-top: var(--space-2);
}
.ds-bar {
  flex: 1 1 0;
  min-width: 2px;
  min-height: 2px;
  border-radius: 3px 3px 0 0;
  background: var(--color-info, #1783ff);
  opacity: 0.9;
}
.ds-bar:hover {
  opacity: 1;
}
.ds-axis {
  display: flex;
  justify-content: space-between;
  margin-top: var(--space-2);
  font-size: var(--text-2xs);
  color: var(--color-text-muted);
}
.ds-usage-state {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-3);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-usage-state--error {
  color: var(--color-danger);
}
</style>

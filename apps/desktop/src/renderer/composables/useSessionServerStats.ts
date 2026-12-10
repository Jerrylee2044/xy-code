import { onMounted, ref, watch } from 'vue';
import { getClientApi, useXYCodeWebClient } from '@xy-code/app-client/client';
import type { ConversationStats } from '@xy-code/app-core/conversation';

export function useSessionServerStats(sessionId: () => string | undefined) {
  const client = useXYCodeWebClient();
  const stats = ref<ConversationStats | null>(null);

  async function refresh(): Promise<void> {
    const id = sessionId();
    if (id === undefined || id.length === 0) {
      stats.value = null;
      return;
    }
    try {
      const page = await getClientApi().getAgentTurns(id, 'main', { pageSize: 1 });
      stats.value = page.stats ?? null;
    } catch {
      stats.value = null;
    }
  }

  onMounted(() => {
    void refresh();
  });
  watch(sessionId, () => {
    void refresh();
  });
  watch(
    () => client.activity.value,
    (now, previous) => {
      if (previous === 'running' && now !== 'running') void refresh();
    },
  );

  return { stats };
}

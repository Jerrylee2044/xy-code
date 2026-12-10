import type { BackgroundTaskInfo } from '@moonshot-ai/xy-code-sdk';

function isDetachableForegroundTask(t: BackgroundTaskInfo): boolean {
  return (
    t.detached === false &&
    t.status === 'running' &&
    (t.kind === 'process' || t.kind === 'agent')
  );
}

export function pickForegroundTasks(
  tasks: readonly BackgroundTaskInfo[],
): BackgroundTaskInfo[] {
  return tasks
    .filter(isDetachableForegroundTask)
    .sort((a, b) => b.startedAt - a.startedAt);
}

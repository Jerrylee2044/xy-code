import type { DesktopApp, NativeCall } from './app';

export async function answerNativeDialog(app: DesktopApp, api: string, answer: unknown): Promise<void> {
  await app.electron.evaluate((_electron, entry) => {
    (globalThis as { __xycodeE2eScriptedAnswers?: unknown[] }).__xycodeE2eScriptedAnswers?.push(entry);
  }, { api, answer });
}

export async function answeredNativeCalls(app: DesktopApp): Promise<NativeCall[]> {
  return app.electron.evaluate(() => [...((globalThis as { __xycodeE2eAnsweredCalls?: NativeCall[] }).__xycodeE2eAnsweredCalls ?? [])]);
}

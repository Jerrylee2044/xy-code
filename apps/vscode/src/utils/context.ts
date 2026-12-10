import * as vscode from "vscode";
import type { XYCodeHarness } from "@xy-code/xy-code-sdk";

export async function updateLoginContext(harness: XYCodeHarness): Promise<boolean> {
  const status = await harness.auth.status();
  const loggedIn = status.providers.some((provider) => provider.hasToken);
  await vscode.commands?.executeCommand?.("setContext", "xycode.isLoggedIn", loggedIn);
  return loggedIn;
}

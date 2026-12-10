import * as vscode from "vscode";

import { Events } from "../shared/bridge";
import { XYCodeWebviewProvider } from "./XYCodeWebviewProvider";
import { onSettingsChange, VSCodeSettings } from "./config/vscode-settings";
import { updateLoginContext } from "./utils/context";
import { activateExtensionTelemetry, deactivateExtensionTelemetry } from "./telemetry";

let outputChannel: vscode.OutputChannel | undefined;
let provider: XYCodeWebviewProvider | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  outputChannel = vscode.window.createOutputChannel("XY Code");
  const remoteInfo = vscode.env.remoteName ? ` (remote: ${vscode.env.remoteName})` : "";
  const version = VSCodeSettings.getExtensionConfig().version;
  log(`XY Code ${version} activating${remoteInfo}`);
  context.subscriptions.push(activateExtensionTelemetry({ version, log }));

  provider = new XYCodeWebviewProvider(
    context.extensionUri,
    context,
    () => outputChannel?.show(),
    (message) => log(message),
  );
  context.subscriptions.push(provider, outputChannel);

  try {
    await updateLoginContext(provider.harness);
  } catch (error) {
    logError("Unable to determine login status", error);
  }

  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider("xycode-baseline", {
      provideTextDocumentContent: async (uri) => {
        const sessionId = new URLSearchParams(uri.query).get("sessionId");
        if (!sessionId || !provider) return "";
        const relativePath = decodeURIComponent(uri.path.replace(/^\//, ""));
        try {
          return await provider.getBaselineContent(sessionId, relativePath);
        } catch (error) {
          logError("Unable to open baseline content", error);
          return "";
        }
      },
    }),
  );

  context.subscriptions.push(
    onSettingsChange((changedKeys) => {
      provider?.broadcast(Events.ExtensionConfigChanged, {
        config: VSCodeSettings.getExtensionConfig(),
        changedKeys,
      });
      if (changedKeys.includes("yoloMode")) {
        void provider
          ?.setYoloModeForActiveSessions(VSCodeSettings.yoloMode)
          .catch((error) => logError("Unable to update session permission", error));
      }
    }),
    vscode.window.registerWebviewViewProvider("xycode.webview", provider, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
  );

  const commands: Record<string, () => void | Promise<void>> = {
    "xycode.clearAllState": async () => {
      await context.globalState.update("xycode.config", undefined);
      await context.globalState.update("xycode.mcpServers", undefined);
      await context.workspaceState.update("xycode.mcpEnabled", undefined);
      await vscode.window.showInformationMessage("XY Code: Extension UI state cleared.");
    },
    "xycode.openInTab": () => {
      provider?.createPanel();
    },
    "xycode.openInSideBar": async () => {
      await vscode.commands.executeCommand("xycode.webview.focus");
    },
    "xycode.focusInput": async () => {
      await vscode.commands.executeCommand("xycode.webview.focus");
      provider?.broadcast(Events.FocusInput, {});
    },
    "xycode.insertMention": async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        await vscode.window.showWarningMessage("No active editor");
        return;
      }
      await vscode.commands.executeCommand("xycode.webview.focus");
      if (!(await provider?.insertEditorMention(editor.document.uri, editor.selection))) {
        await vscode.window.showWarningMessage("The active file is outside the selected working directory.");
      }
    },
    "xycode.newConversation": async () => {
      await vscode.commands.executeCommand("xycode.webview.focus");
      provider?.broadcast(Events.NewConversation, {});
    },
    "xycode.showLogs": () => outputChannel?.show(),
    "xycode.resetXYCode": () => provider?.resetAllWebviews(),
    "xycode.logout": async () => {
      await vscode.commands.executeCommand("xycode.webview.focus");
      await vscode.window.showInformationMessage("Use the logout button in XY Code settings.");
    },
  };

  for (const [id, handler] of Object.entries(commands)) {
    context.subscriptions.push(vscode.commands.registerCommand(id, handler));
  }

  log("XY Code activated");
}

export async function deactivate(): Promise<void> {
  log("XY Code deactivating");
  try {
    await provider?.shutdown();
  } finally {
    provider = undefined;
    await deactivateExtensionTelemetry();
  }
}

function log(message: string): void {
  outputChannel?.appendLine(`[${new Date().toISOString()}] ${message}`);
}

function logError(message: string, error: unknown): void {
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  log(`${message}: ${detail}`);
}

export { log };

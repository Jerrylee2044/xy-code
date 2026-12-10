import * as vscode from "vscode";

import {
  createXYCodeRegionResolver,
  XY_CODE_PROVIDER_NAME,
  type XYCodeRegionAuthRead,
  type XYCodeRegionResolution,
  type XYCodeRegionResolver,
} from "@xy-code/xy-code-oauth";
import { loadRuntimeConfigSafe, resolveConfigPath } from "@xy-code/xy-code-sdk";

export interface ExtensionRegionOptions {
  readonly homeDir: string;
  readonly refresh?: boolean;
}

export function readPersistedXYCodeOAuthRef(
  homeDir: string,
): { readonly key: string; readonly oauthHost?: string } | undefined {
  return loadRuntimeConfigSafe(resolveConfigPath({ homeDir })).config.providers?.[
    XY_CODE_PROVIDER_NAME
  ]?.oauth;
}

function readAuth(homeDir: string): XYCodeRegionAuthRead {
  try {
    const result = loadRuntimeConfigSafe(resolveConfigPath({ homeDir }));
    if (result.fileError !== undefined) return { status: "unreadable" };
    const ref = result.config.providers?.[XY_CODE_PROVIDER_NAME]?.oauth;
    return ref === undefined ? { status: "logged-out" } : { status: "logged-in", ref };
  } catch {
    return { status: "unreadable" };
  }
}

const resolvers = new Map<string, XYCodeRegionResolver>();

export function resolveExtensionRegion(options: ExtensionRegionOptions): XYCodeRegionResolution {
  let resolver = resolvers.get(options.homeDir);
  if (resolver === undefined) {
    resolver = createXYCodeRegionResolver({
      homeDir: options.homeDir,
      readAuth: () => readAuth(options.homeDir),
      authFilePath: resolveConfigPath({ homeDir: options.homeDir }),
      readMarker: process.env["XY_CODE_REGION_MARKER"] !== "off",
      allowLocalInference: vscode.env?.remoteName === undefined,
    });
    resolvers.set(options.homeDir, resolver);
  }
  return options.refresh === true ? resolver.refresh() : resolver.current();
}

export function resetExtensionRegionCache(): void {
  resolvers.clear();
}

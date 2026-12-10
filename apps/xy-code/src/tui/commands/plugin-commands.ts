import type { PluginCommandDef } from '@xy-code/xy-code-sdk';

import type { XYCodeSlashCommand } from './types';

export interface PluginSlashCommands {
  readonly commands: readonly XYCodeSlashCommand[];
  readonly commandMap: ReadonlyMap<string, string>;
}

export function pluginCommandName(pluginId: string, name: string): string {
  return `${pluginId}:${name}`;
}

export function buildPluginSlashCommands(defs: readonly PluginCommandDef[]): PluginSlashCommands {
  const commandMap = new Map<string, string>();
  const commands = defs.map((def) => {
    const commandName = pluginCommandName(def.pluginId, def.name);
    commandMap.set(commandName, def.body);
    return {
      name: commandName,
      aliases: [],
      description: def.description,
    } satisfies XYCodeSlashCommand;
  });
  return { commands, commandMap };
}

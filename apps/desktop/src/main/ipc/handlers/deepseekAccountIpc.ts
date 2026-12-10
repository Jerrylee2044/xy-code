import { app, ipcMain } from 'electron';
import type { DeepSeekUsageRange } from '../../../shared/deepseek-account';
import { IPC } from '../ipc-channels';
import {
  connectDeepSeekAccount,
  disconnectDeepSeekAccount,
  getDeepSeekAccountDetails,
  getDeepSeekAccountStatus,
  getDeepSeekUsage,
} from '../../deepseek/account';
import { cancelDeepSeekLogin, loginDeepSeekAccount } from '../../deepseek/oauth';

const USAGE_RANGES: ReadonlySet<string> = new Set(['last7Days', 'last30Days', 'thisMonth']);

export function registerDeepSeekAccountIpc(): void {
  ipcMain.handle(IPC.deepseekAccountStatus, () => getDeepSeekAccountStatus());
  ipcMain.handle(IPC.deepseekAccountDetails, () => getDeepSeekAccountDetails(app.getVersion()));
  ipcMain.handle(IPC.deepseekAccountUsage, (_event, range: unknown) => {
    const value: DeepSeekUsageRange =
      typeof range === 'string' && USAGE_RANGES.has(range) ? (range as DeepSeekUsageRange) : 'last30Days';
    return getDeepSeekUsage(value, app.getVersion());
  });
  ipcMain.handle(IPC.deepseekAccountConnect, () => connectDeepSeekAccount());
  ipcMain.handle(IPC.deepseekAccountLogin, () => loginDeepSeekAccount());
  ipcMain.handle(IPC.deepseekAccountCancelLogin, () => cancelDeepSeekLogin());
  ipcMain.handle(IPC.deepseekAccountDisconnect, () => {
    cancelDeepSeekLogin();
    return disconnectDeepSeekAccount();
  });
}

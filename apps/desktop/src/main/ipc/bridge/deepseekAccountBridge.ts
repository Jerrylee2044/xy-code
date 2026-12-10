import { ipcRenderer } from 'electron';
import { IPC } from '../ipc-channels';
import type {
  DeepSeekAccountActionResult,
  DeepSeekAccountDetails,
  DeepSeekAccountStatus,
  DeepSeekUsage,
  DeepSeekUsageRange,
} from '../../../shared/deepseek-account';

export type DeepSeekAccountBridge = {
  deepseekAccount: {
    status: () => Promise<DeepSeekAccountStatus>;
    details: () => Promise<DeepSeekAccountDetails | null>;
    usage: (range: DeepSeekUsageRange) => Promise<DeepSeekUsage | null>;
    connect: () => Promise<DeepSeekAccountActionResult>;
    login: () => Promise<DeepSeekAccountActionResult>;
    cancelLogin: () => Promise<void>;
    disconnect: () => Promise<DeepSeekAccountActionResult>;
  };
};

export const deepseekAccountBridge: DeepSeekAccountBridge = {
  deepseekAccount: {
    status: () => ipcRenderer.invoke(IPC.deepseekAccountStatus) as Promise<DeepSeekAccountStatus>,
    details: () => ipcRenderer.invoke(IPC.deepseekAccountDetails) as Promise<DeepSeekAccountDetails | null>,
    usage: (range) => ipcRenderer.invoke(IPC.deepseekAccountUsage, range) as Promise<DeepSeekUsage | null>,
    connect: () => ipcRenderer.invoke(IPC.deepseekAccountConnect) as Promise<DeepSeekAccountActionResult>,
    login: () => ipcRenderer.invoke(IPC.deepseekAccountLogin) as Promise<DeepSeekAccountActionResult>,
    cancelLogin: () => ipcRenderer.invoke(IPC.deepseekAccountCancelLogin) as Promise<void>,
    disconnect: () => ipcRenderer.invoke(IPC.deepseekAccountDisconnect) as Promise<DeepSeekAccountActionResult>,
  },
};

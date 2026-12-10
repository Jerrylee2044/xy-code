import { contextBridge } from 'electron';
import { browserBridge, type BrowserBridge } from './bridge/browserBridge';
import { deepseekAccountBridge, type DeepSeekAccountBridge } from './bridge/deepseekAccountBridge';
import { releaseBridge, type ReleaseBridge } from './bridge/releaseBridge';
import { systemBridge, type SystemBridge } from './bridge/systemBridge';
import { windowBridge, type WindowBridge } from './bridge/windowBridge';

export type KimiDesktopApi = WindowBridge & ReleaseBridge & SystemBridge & BrowserBridge & DeepSeekAccountBridge;

export const api: KimiDesktopApi = {
  ...windowBridge,
  ...releaseBridge,
  ...systemBridge,
  ...browserBridge,
  ...deepseekAccountBridge,
};

contextBridge.exposeInMainWorld('kimiDesktop', api);

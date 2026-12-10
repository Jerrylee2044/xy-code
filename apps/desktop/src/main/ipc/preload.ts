import { contextBridge } from 'electron';
import { browserBridge, type BrowserBridge } from './bridge/browserBridge';
import { deepseekAccountBridge, type DeepSeekAccountBridge } from './bridge/deepseekAccountBridge';
import { releaseBridge, type ReleaseBridge } from './bridge/releaseBridge';
import { systemBridge, type SystemBridge } from './bridge/systemBridge';
import { windowBridge, type WindowBridge } from './bridge/windowBridge';

export type XYCodeDesktopApi = WindowBridge & ReleaseBridge & SystemBridge & BrowserBridge & DeepSeekAccountBridge;

export const api: XYCodeDesktopApi = {
  ...windowBridge,
  ...releaseBridge,
  ...systemBridge,
  ...browserBridge,
  ...deepseekAccountBridge,
};

contextBridge.exposeInMainWorld('xyCodeDesktop', api);

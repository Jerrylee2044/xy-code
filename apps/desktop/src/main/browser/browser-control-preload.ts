import { contextBridge, ipcRenderer } from 'electron';
import type { BrowserControlSurfaceBridge } from '../../shared/browser-control';
import { browserValidators } from '../../shared/browser-control';

const bridge: BrowserControlSurfaceBridge = {
  ready: () => ipcRenderer.send('xycode:browser-control-ready'),
  takeOver: (browserId, revision) => {
    if (browserValidators.takeover.Check({ browserId, revision })) ipcRenderer.send('xycode:browser-control-takeover', { browserId, revision });
  },
  downloadAction: (action) => {
    if (browserValidators.downloadAction.Check(action)) ipcRenderer.send('xycode:browser-control-download', action);
  },
  onDialogs: (cb) => {
    const listener = (_event: unknown, dialogs: unknown) => { if (browserValidators.dialogs.Check(dialogs)) cb(dialogs); };
    ipcRenderer.on('xycode:browser-control-dialogs', listener);
    return () => ipcRenderer.removeListener('xycode:browser-control-dialogs', listener);
  },
  onSurface: (cb) => {
    const listener = (_event: unknown, surface: unknown) => { if (browserValidators.surface.Check(surface)) cb(surface); };
    ipcRenderer.on('xycode:browser-control-surface', listener);
    return () => ipcRenderer.removeListener('xycode:browser-control-surface', listener);
  },
  onActivity: (cb) => {
    const listener = (_event: unknown, activity: unknown) => { if (browserValidators.activity.Check(activity)) cb(activity); };
    ipcRenderer.on('xycode:browser-control-activity', listener);
    return () => ipcRenderer.removeListener('xycode:browser-control-activity', listener);
  },
  onResizing: (cb) => {
    const listener = () => cb();
    ipcRenderer.on('xycode:browser-control-resizing', listener);
    return () => ipcRenderer.removeListener('xycode:browser-control-resizing', listener);
  },
  onPointer: (cb) => {
    const listener = (_event: unknown, pointer: unknown) => { if (browserValidators.pointer.Check(pointer)) cb(pointer); };
    ipcRenderer.on('xycode:browser-control-pointer', listener);
    return () => ipcRenderer.removeListener('xycode:browser-control-pointer', listener);
  },
};
contextBridge.exposeInMainWorld('xyCodeBrowserControl', bridge);

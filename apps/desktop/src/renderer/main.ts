import './uiPreferencesBoot';
import { createApp } from 'vue';
import { IconResolverKey } from '@xy-code/app-ui';
import { XYCodeI18nKey, type XYCodeI18nApi } from '@xy-code/app-i18n';
import App from './App.vue';
import BrandLogo from './components/onboarding/BrandLogo.vue';
import { FontPreviewBrandKey } from '@xy-code/app-components';
import i18n from './i18n';
import { initClientApi, setXYCodeClientDeps, setSessionLifecycleHandlers } from '@xy-code/app-client/client';
import { createXYCodeToast } from '@xy-code/app-client/client';
import { AppToasts } from '@xy-code/app-components';
import { clientPinia } from '@xy-code/app-client/stores';
import { initVibrancy } from './composables/useVibrancy';
import { useFontPrefs } from '@xy-code/app-core/composables';
import { isDesktop, hasCustomTitleBar, isMacosDesktop, isWindowsDesktop } from '@xy-code/app-core/lib';
import { destroyPanelSessionSnapshot, panelDraftContextKey, forkPanelBrowserTabs } from '@xy-code/app-client/composables';
import { getNativeBrowserBridge } from './lib/nativeBrowser';
import { copyBrowserReceipts, deleteBrowserReceipts } from './lib/browserReceipts';
import { createBrowserId } from '../shared/browser';
import { clonedBrowserTabPayload } from './lib/browserTabClone';
import { getIcon, type IconName } from '@xy-code/app-ui/icons';
import {
  configureTrace,
  installClientErrorCapture,
  reportRendererException,
} from '@xy-code/app-client/trace';
import { isBenignWindowError, reportRendererError } from './debug/rendererErrors';
import {
  setPluginsShelfEventHandler,
  setProductTracker,
  setSessionIntentConsumer,
} from '@xy-code/app-client/contracts';
import { productTracker } from './lib/track';
import { setComposerKeymapResolver } from '@xy-code/app-client/contracts';
import { desktopComposerKeymapResolver } from './lib/composerKeymap';
import { getXYCodeWebApi as getDaemonApi } from './api';
import { nativeTerminalDraftKey, useNativeTerminal } from './composables/useNativeTerminal';
import { handlePluginsShelfEvent } from '@xy-code/app-client/composables';
import { consumeSessionIntent } from './lib/session-intent';
import { reportStartupMilestone } from './lib/startupMilestones';
import './style.css';

const desktopVariant = typeof __XY_CODE_DESKTOP__ !== 'undefined' && __XY_CODE_DESKTOP__;

configureTrace(
  desktopVariant
    ? {
        logPrefix: '[xy-code]',
        logFilePrefix: 'xy-code-log',
        ignoreWindowError: isBenignWindowError,
        onRendererError: reportRendererError,
      }
    : { logPrefix: '[xycode-web]', logFilePrefix: 'xycode-web-log' },
);
installClientErrorCapture();
useFontPrefs();

if (desktopVariant) {
  setProductTracker(productTracker);
  setComposerKeymapResolver(desktopComposerKeymapResolver);
}

initClientApi(getDaemonApi());
setSessionIntentConsumer(consumeSessionIntent);
setPluginsShelfEventHandler(handlePluginsShelfEvent);

setXYCodeClientDeps({
  t: (key, params) => (params === undefined ? i18n.global.t(key) : i18n.global.t(key, params)),
});

setSessionLifecycleHandlers({
  onSessionDestroyed: (sessionId) => {
    useNativeTerminal().destroySession(sessionId);
    destroyPanelSessionSnapshot(sessionId);
  },
  onSessionDeleted: deleteBrowserReceipts,
  onSessionForked: async (source, target) => {
    await copyBrowserReceipts(source, target);
    const bridge = getNativeBrowserBridge();
    if (bridge === null) return;
    await forkPanelBrowserTabs(source, target, async (payload) => {
      const browserId = createBrowserId();
      const state = await bridge.browserClone(payload.browserId, browserId);
      return clonedBrowserTabPayload(payload, browserId, state);
    });
  },
  onWorkspaceDestroyed: (workspaceId, _root, sessionIds) => {
    const terminals = useNativeTerminal();
    for (const id of sessionIds) {
      terminals.destroySession(id);
      destroyPanelSessionSnapshot(id);
    }
    terminals.destroySession(nativeTerminalDraftKey(workspaceId));
    destroyPanelSessionSnapshot(panelDraftContextKey(workspaceId));
  },
});

const app = createApp(App).use(i18n);
app.config.errorHandler = (err, _instance, info) => reportRendererException(err, info);
app.use(clientPinia);
const xyCodeI18n: XYCodeI18nApi = {
  t: (key, params) => i18n.global.t(key, params as never),
};
app.provide(XYCodeI18nKey, xyCodeI18n);
app.provide(IconResolverKey, (name) => getIcon(name as IconName)?.component);
app.provide(FontPreviewBrandKey, BrandLogo);
app.use(createXYCodeToast(AppToasts));

if (isMacosDesktop) {
  document.documentElement.classList.add('macos-desktop');
  initVibrancy();
}

if (isWindowsDesktop) document.documentElement.classList.add('windows-desktop');

if (hasCustomTitleBar) document.documentElement.classList.add('custom-titlebar');

app.mount('#app');
if (desktopVariant) reportStartupMilestone('ui-mounted');

if (isDesktop) {
  const bridge = (window as unknown as { xyCodeDesktop?: { setTheme: (s: 'light' | 'dark' | 'system') => void } }).xyCodeDesktop;
  if (bridge) {
    const report = () => {
      const v = document.documentElement.dataset.colorScheme;
      bridge.setTheme(v === 'light' || v === 'dark' ? v : 'system');
    };
    new MutationObserver(report).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-color-scheme'],
    });
    report();
  }
}

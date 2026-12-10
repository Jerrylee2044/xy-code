import { createApp } from 'vue';
import { IconResolverKey } from '@xy-code/app-ui';
import { createXYCodeI18n } from '@xy-code/app-i18n';
import { getIcon, type IconName } from '@xy-code/app-ui/icons';
import '@xy-code/app-ui/style.css';
import './screenshot.css';
import ScreenshotOverlay from './ScreenshotOverlay.vue';

const app = createApp(ScreenshotOverlay);
app.use(createXYCodeI18n({}));
app.provide(IconResolverKey, (name) => getIcon(name as IconName)?.component);
app.mount('#app');

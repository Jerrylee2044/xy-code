import { createApp } from 'vue';
import { IconResolverKey } from '@xy-code/app-ui';
import { getIcon, type IconName } from '@xy-code/app-ui/icons';
import '@xy-code/app-ui/style.css';
import './pin.css';
import PinnedScreenshot from './PinnedScreenshot.vue';

const app = createApp(PinnedScreenshot);
app.provide(IconResolverKey, (name) => getIcon(name as IconName)?.component);
app.mount('#app');

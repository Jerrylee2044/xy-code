import { uiPreferences } from '@xy-code/app-core/lib';
import { uiPreferencesServerKey } from './api/config';

uiPreferences.bind(uiPreferencesServerKey());

import { createXYCodeI18n, detect } from '@xy-code/app-i18n';
import { safeSetString, STORAGE_KEYS } from '@xy-code/app-core/lib';

export const availableLocales = [
  { code: 'en', label: 'English' },
  { code: 'zh', label: '简体中文' },
] as const;

export type LocaleCode = (typeof availableLocales)[number]['code'];

export const i18n = createXYCodeI18n({ locale: detect() });

export function setLocale(l: LocaleCode): void {
  i18n.global.locale.value = l;
  safeSetString(STORAGE_KEYS.locale, l);
}

export default i18n;

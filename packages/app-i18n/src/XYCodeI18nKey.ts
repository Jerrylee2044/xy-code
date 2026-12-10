import { inject, type InjectionKey } from 'vue';
import { useI18n } from 'vue-i18n';

export interface XYCodeI18nApi {
  readonly t: (key: string, params?: Record<string, unknown>) => string;
  readonly locale?: string;
}

export const XYCodeI18nKey: InjectionKey<XYCodeI18nApi> = Symbol('XYCodeI18n');

const identity: XYCodeI18nApi = { t: (key) => key };

export function useXYCodeI18n(): XYCodeI18nApi {
  const provided = inject(XYCodeI18nKey, null);
  if (provided) return provided;
  try {
    const composer = useI18n();
    return {
      t: (key, params) => composer.t(key, params as never),
      locale: composer.locale.value,
    };
  } catch {
    return identity;
  }
}

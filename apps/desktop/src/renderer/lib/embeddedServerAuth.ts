import { clearCredential, initServerAuth } from '@xy-code/app-core/lib';

export function clearEmbeddedServerCredential(search: string): boolean {
  if (new URLSearchParams(search).get('xycode_embedded') !== '1') return false;
  initServerAuth();
  clearCredential();
  return true;
}

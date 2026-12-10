import type { HostRoutingControls, XYCodeWebApi } from '@xy-code/app-core/api';
import { resetObservationScopes } from './observationScope';

let currentApi: XYCodeWebApi | null = null;

export function initClientApi(api: XYCodeWebApi): void {
  currentApi = api;
}

export function resetClientApi(): void {
  resetObservationScopes();
  currentApi = null;
}

export function getClientApi(): XYCodeWebApi {
  if (currentApi === null) {
    throw new Error('[@xy-code/app-client] client api not initialized — call initClientApi() at app bootstrap');
  }
  return currentApi;
}

export function getDeviceApi(hostId: string | undefined): XYCodeWebApi {
  const api = getClientApi() as XYCodeWebApi & Partial<HostRoutingControls>;
  if (api.deviceApi !== undefined) return api.deviceApi(hostId);
  if (hostId === undefined) return api;
  throw new Error(`SSH host "${hostId}" is unavailable without host routing`);
}

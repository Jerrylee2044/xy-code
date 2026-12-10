import type { ClientIdentity, CredentialStore, Tracer } from '../contracts';
import { DaemonXYCodeWebApi } from './daemon/client';
import { HostRouter } from './hostRouting';
import type { XYCodeWebApi } from './types';

export interface CreateXYCodeWebApiDeps {
  origin: string;
  identity: ClientIdentity;
  tracer: Tracer;
  credentialStore: CredentialStore;
}

export function createXYCodeWebApi(deps: CreateXYCodeWebApiDeps): XYCodeWebApi {
  const clientFor = (origin: string, includeHosts = false): DaemonXYCodeWebApi =>
    new DaemonXYCodeWebApi({
      origin,
      identity: deps.identity,
      tracer: deps.tracer,
      credentialStore: deps.credentialStore,
      includeHosts,
    });
  return new HostRouter(clientFor(deps.origin, true), (hostId) =>
    clientFor(`${deps.origin}/api/v1/hosts/${encodeURIComponent(hostId)}/proxy`),
  ).createApi();
}

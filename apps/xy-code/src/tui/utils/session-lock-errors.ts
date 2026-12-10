import { ErrorCodes, isXYCodeError } from '@xy-code/xy-code-sdk/lite';

export function isSessionOccupiedError(error: unknown): boolean {
  return isXYCodeError(error) && error.code === ErrorCodes.SESSION_OCCUPIED;
}

export function isSessionStaleError(error: unknown): boolean {
  return isXYCodeError(error) && error.code === ErrorCodes.SESSION_STALE;
}

export function occupiedHolderClientId(error: unknown): string {
  if (!isXYCodeError(error)) return 'unknown';
  const details = error.details as { holder?: { clientIdentity?: string } } | null | undefined;
  return details?.holder?.clientIdentity ?? 'unknown';
}

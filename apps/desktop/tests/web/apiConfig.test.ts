import { describe, expect, it } from 'vitest';

import { readXYCodeApiConfig } from '../../src/renderer/api/config';

describe('readXYCodeApiConfig identity', () => {
  it('falls back to the web identity when the desktop define is absent', () => {
    const config = readXYCodeApiConfig();
    expect(config.clientName).toBe('xy-code-web');
    expect(config.clientUiMode).toBe('web');
  });
});

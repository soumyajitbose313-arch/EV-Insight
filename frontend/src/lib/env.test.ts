import { describe, expect, it } from 'vitest';

import { parseEnv } from '@/lib/env';

// No API address by default: it must come from the build environment.
const defaults = {
  VITE_ENABLE_HEALTH_TONE: false,
  VITE_ENABLE_3D: true,
};

describe('parseEnv', () => {
  it('uses the defaults when nothing is set', () => {
    expect(parseEnv({})).toEqual(defaults);
  });

  it('treats blank values as not set', () => {
    expect(
      parseEnv({ VITE_API_BASE_URL: '', VITE_ENABLE_HEALTH_TONE: ' ', VITE_ENABLE_3D: '' }),
    ).toEqual(defaults);
  });

  it('reads supplied values', () => {
    expect(
      parseEnv({
        VITE_API_BASE_URL: 'https://api.example.test',
        VITE_ENABLE_HEALTH_TONE: 'true',
        VITE_ENABLE_3D: 'false',
      }),
    ).toEqual({
      VITE_API_BASE_URL: 'https://api.example.test',
      VITE_ENABLE_HEALTH_TONE: true,
      VITE_ENABLE_3D: false,
    });
  });

  it.each([
    ['VITE_API_BASE_URL', 'not a url'],
    ['VITE_API_BASE_URL', 'ftp://example.test'],
    ['VITE_ENABLE_HEALTH_TONE', 'yes'],
    ['VITE_ENABLE_3D', '1'],
  ])('rejects %s = %s and names the variable', (name, value) => {
    expect(() => parseEnv({ [name]: value })).toThrow(name);
  });
});

import { describe, it, expect } from 'vitest';
import { loadEnv } from 'vite';

describe('.env.production', () => {
  it('only ever holds a publishable key: everything in it ships to browsers', () => {
    const { VITE_SCORES_KEY: key = '', VITE_SCORES_URL: url = '' } = loadEnv('production', process.cwd(), 'VITE_SCORES_');
    expect(key).toMatch(/^(sb_publishable_.+)?$/);
    expect(url).toMatch(/^(https:\/\/[^/]+)?$/);
    expect(Boolean(key)).toBe(Boolean(url));
  });
});

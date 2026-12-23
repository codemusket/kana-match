import { describe, it, expect, vi } from 'vitest';
import { createRestSharedScores, sharedScoresFromEnv } from './restSharedScores.js';

const reply = (status, body) => new Response(JSON.stringify(body), { status });
const make = (response) => {
  const fetch = vi.fn(async () => response);
  return { fetch, api: createRestSharedScores({ url: 'https://db.test', key: 'sb_publishable_x', fetch }) };
};

describe('restSharedScores (G6)', () => {
  it('lists the ranked top 10 for one setup', async () => {
    const { fetch, api } = make(reply(200, [{ id: 1, name: 'Aki', moves: 5, seconds: 42, created_at: '2026-01-02T12:00:00+00:00' }]));
    expect(await api.list('hira-romaji:a,ka')).toEqual([
      { id: 1, name: 'Aki', moves: 5, seconds: 42, date: '2026-01-02T12:00:00+00:00' }]);
    const [url, init] = fetch.mock.calls[0];
    const u = new URL(url);
    expect(u.origin + u.pathname).toBe('https://db.test/rest/v1/scores');
    expect(Object.fromEntries(u.searchParams)).toEqual({
      select: 'id,name,moves,seconds,created_at',
      setup_key: 'eq.hira-romaji:a,ka',
      order: 'moves,seconds,created_at',
      limit: '10',
    });
    // Publishable keys are not JWTs: apikey header only, never Authorization.
    expect(init.headers).toEqual({ apikey: 'sb_publishable_x' });
  });

  it('I6: lists the best games of all setups together', async () => {
    const { fetch, api } = make(reply(200, [{ id: 1, setup_key: 'hira-romaji:a', name: 'Aki', moves: 5, seconds: 42, created_at: '2026-01-02T12:00:00+00:00' }]));
    expect(await api.listAll()).toEqual([
      { id: 1, setupKey: 'hira-romaji:a', name: 'Aki', moves: 5, seconds: 42, date: '2026-01-02T12:00:00+00:00' }]);
    expect(Object.fromEntries(new URL(fetch.mock.calls[0][0]).searchParams)).toEqual({
      select: 'id,setup_key,name,moves,seconds,created_at',
      order: 'moves,seconds,created_at',
      limit: '1000',
    });
  });

  it('submits a score and returns its id', async () => {
    const { fetch, api } = make(reply(201, [{ id: 7 }]));
    expect(await api.submit('hira-romaji:a', { name: 'Aki', moves: 5, seconds: 42 })).toEqual({ id: 7 });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('https://db.test/rest/v1/scores?select=id');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ apikey: 'sb_publishable_x', 'Content-Type': 'application/json', Prefer: 'return=representation' });
    expect(JSON.parse(init.body)).toEqual({ setup_key: 'hira-romaji:a', name: 'Aki', moves: 5, seconds: 42 });
  });

  it('G5: an error reply rejects, and every request has a timeout', async () => {
    const { fetch, api } = make(reply(503, {}));
    await expect(api.list('k')).rejects.toThrow(/503/);
    expect(fetch.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  it('uses the browser fetch by default', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(reply(200, []));
    expect(await createRestSharedScores({ url: 'https://db.test', key: 'k' }).list('k')).toEqual([]);
    spy.mockRestore();
  });

  it('G6: is off unless both settings are present', () => {
    expect(sharedScoresFromEnv({})).toBeNull();
    expect(sharedScoresFromEnv({ VITE_SCORES_URL: 'https://db.test', VITE_SCORES_KEY: '' })).toBeNull();
    expect(sharedScoresFromEnv({ VITE_SCORES_URL: 'https://db.test', VITE_SCORES_KEY: 'k' })).toHaveProperty('submit');
  });
});

import { describe, it, expect } from 'vitest';
import { logGame, progressFor, MAX_GAMES } from './progress.js';

const config = (rows, over = {}) => ({ mode: 'hira-romaji', rows, order: 'rows', ...over });
const game = (slips, setupKey = 'hira-romaji:a,ka:rows') => ({ setupKey, slips, date: '2026-01-02T12:00:00.000Z' });
const fakeLog = (games = []) => ({ games, load() { return this.games; }, save(next) { this.games = next; } });

describe('logGame (M6)', () => {
  it('adds the game to the end, with its setup', () => {
    const log = fakeLog([game(3)]);
    const added = game(1);
    const games = logGame(log, config(['a', 'ka']), { moves: 12, seconds: 9, slips: 1, date: added.date });
    expect(games).toEqual([game(3), added]);
    expect(log.games).toEqual(games);
  });

  it('keeps the latest games only', () => {
    const log = fakeLog(Array.from({ length: MAX_GAMES }, (_, i) => game(i)));
    logGame(log, config(['a', 'ka']), { slips: 7, date: game(0).date });
    expect(log.games).toHaveLength(MAX_GAMES);
    expect(log.games[0].slips).toBe(1);
    expect(log.games.at(-1).slips).toBe(7);
  });
});

describe('progressFor (M7)', () => {
  it('keeps to boards of a similar size and the same shuffle, in any match mode', () => {
    const games = [
      game(0, 'hira-romaji:a,ka:rows'), // 10 pairs
      game(10, 'kata-romaji:sa,ta:rows'), // 10 pairs
      game(2, 'hira-romaji:ya,ma:rows'), // 8 pairs
      game(5, 'hira-romaji:a:rows'), // 5 pairs
      game(5, 'hira-romaji:a,ka,sa:rows'), // 15 pairs
      game(5, 'hira-romaji:a,ka:all'),
    ];
    expect(progressFor(games, config(['a', 'ka']))).toMatchObject({ values: [100, 50, 80], board: '6 to 10 pairs, shuffled rows' });
    expect(progressFor(games, config(['a']))).toMatchObject({ values: [50], board: 'up to 5 pairs, shuffled rows' });
    expect(progressFor(games, config(['a', 'ka'], { order: 'all' }))).toMatchObject({ values: [66], board: '6 to 10 pairs, whole board' });
    expect(progressFor(games, config(['a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa', 'ga', 'za'])))
      .toMatchObject({ values: [], board: 'over 50 pairs, shuffled rows' });
  });

  it('shows the last 20 games', () => {
    const { values } = progressFor([game(10), ...Array.from({ length: 20 }, () => game(0))], config(['a', 'ka']));
    expect(values).toEqual(Array(20).fill(100));
  });

  it('nothing picked has no progress', () => {
    expect(progressFor([game(0)], config([])).values).toEqual([]);
  });
});

describe('progressFor (M8)', () => {
  const trend = (...slips) => progressFor(slips.map((s) => game(s)), config(['a', 'ka'])).trend;

  it('needs 6 games', () => {
    expect(trend(10, 0, 0, 0)).toEqual({ needed: 2 });
  });

  it('compares the latest games with the earliest', () => {
    expect(trend(10, 10, 10, 0, 0, 0)).toEqual({ needed: 0, count: 3, before: 50, now: 100 });
    expect(trend(0, 0, 0, 10, 10, 10)).toEqual({ needed: 0, count: 3, before: 100, now: 50 });
  });

  it('compares 5 at most', () => {
    expect(trend(10, 10, 10, 10, 10, 1, 1, 1, 0, 0, 0, 0, 0)).toEqual({ needed: 0, count: 5, before: 50, now: 100 });
  });
});

import { describe, it, expect } from 'vitest';
import { setupKey, addScore, bestGames, recordScore, MAX_SCORES } from './scores.js';

const A = { mode: 'hira-romaji', rows: ['a'], order: 'rows' };
const A_KA = { ...A, rows: ['a', 'ka'] };
const ranked = (...points) => points.map((p, i) => ({ points: p, id: i }));
const game = (moves, seconds = 0, day = 1) => ({ moves, seconds, date: `2026-01-0${day}T12:00:00.000Z` });

function memoryStore(saved = {}) {
  return {
    saved,
    load: (k) => saved[k] ?? [],
    loadAll: () => Object.entries(saved).map(([key, list]) => ({ setupKey: key, list })),
    save: (k, list) => { saved[k] = list; },
  };
}

describe('high scores', () => {
  it('F1: each mode, row and shuffle choice has its own key', () => {
    const keys = ['hira-romaji:a', ...[A, { ...A, order: 'all' }, A_KA, { ...A, mode: 'kata-romaji' }].map(setupKey)];
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('F2: ranks by points; on a tie the earlier game stays ahead', () => {
    const { list, rank } = addScore(ranked(900, 500), { points: 500, id: 'new' });
    expect(list.map((s) => s.id)).toEqual([0, 1, 'new']);
    expect(rank).toBe(3);
    expect(addScore(ranked(900, 500), { points: 901 }).rank).toBe(1);
  });

  it('F2: keeps five by default, and gives no rank outside the list', () => {
    const full = ranked(9, 8, 7, 6, 5);
    expect(MAX_SCORES).toBe(5);
    expect(addScore(full, { points: 10 }).list.map((s) => s.points)).toEqual([10, 9, 8, 7, 6]);
    expect(addScore(full, { points: 5 })).toEqual({ list: full, rank: null });
    expect(addScore(full, { points: 5 }, 10).rank).toBe(6);
  });

  it('F2/P4: one list over all setups, older games included', () => {
    const store = memoryStore({
      'hira-romaji:a': [game(5)], // 250, chart order
      'hira-romaji:a:rows': [game(5), game(6)], // 500, 490
      'hira-romaji:a,ka:rows': [game(12, 30)], // 950
    });
    expect(bestGames(store).map((s) => [s.setupKey, s.points])).toEqual([
      ['hira-romaji:a,ka:rows', 950], ['hira-romaji:a:rows', 500], ['hira-romaji:a:rows', 490], ['hira-romaji:a', 250]]);
  });

  it('F2: ties over setups go to the earlier game', () => {
    const store = memoryStore({ 'hira-romaji:a:rows': [game(5, 0, 2)], 'kata-romaji:a:rows': [game(5, 0, 1)] });
    expect(bestGames(store).map((s) => s.setupKey)).toEqual(['kata-romaji:a:rows', 'hira-romaji:a:rows']);
  });

  it('F1: recordScore saves under the setup and returns the overall list with the rank', () => {
    const store = memoryStore({ [setupKey(A_KA)]: [game(10)], [setupKey(A)]: [game(9)] });
    const { list, rank } = recordScore(store, A, game(5, 0, 2));
    expect(list.map((s) => s.points)).toEqual([1000, 500, 460]);
    expect(rank).toBe(2);
    expect(store.saved[setupKey(A)]).toEqual([game(5, 0, 2), game(9)]);
    expect(bestGames(store)).toEqual(list);
  });

  it('F1: a game outside the overall top five has no rank', () => {
    const store = memoryStore({ [setupKey(A_KA)]: [10, 11, 12, 13, 14].map((m) => game(m)) });
    expect(recordScore(store, A, game(5)).rank).toBeNull();
  });
});

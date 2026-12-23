import { describe, it, expect } from 'vitest';
import { setupKey, addScore, recordScore, MAX_SCORES } from './scores.js';

const game = (moves, day = 1, seconds = 30) => ({ moves, seconds, date: `2026-01-0${day}T12:00:00.000Z` });

describe('high scores', () => {
  it('F1: each mode, row and shuffle choice has its own key, apart from the older chart-order scores', () => {
    const keys = [
      'hira-romaji:a', // before the shuffle choice
      setupKey({ mode: 'hira-romaji', rows: ['a'], order: 'rows' }),
      setupKey({ mode: 'hira-romaji', rows: ['a'], order: 'all' }),
      setupKey({ mode: 'hira-romaji', rows: ['a', 'ka'], order: 'rows' }),
      setupKey({ mode: 'kata-romaji', rows: ['a'], order: 'rows' }),
    ];
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('F2: ranks by fewest moves and reports the rank', () => {
    const { list, rank } = addScore([game(5), game(9)], game(7, 2));
    expect(list.map((s) => s.moves)).toEqual([5, 7, 9]);
    expect(rank).toBe(2);
  });

  it('F2: time breaks a tie on moves, but never beats fewer moves', () => {
    const { list, rank } = addScore([game(5, 1, 90), game(6, 1, 40)], game(6, 2, 20));
    expect(list).toEqual([game(5, 1, 90), game(6, 2, 20), game(6, 1, 40)]);
    expect(rank).toBe(2);
  });

  it('F2: on a full tie the earlier game stays ahead', () => {
    const { list, rank } = addScore([game(5, 1)], game(5, 2));
    expect(list).toEqual([game(5, 1), game(5, 2)]);
    expect(rank).toBe(2);
  });

  it('F2: keeps five, dropping the worst', () => {
    const full = [5, 6, 7, 8, 9].map((m) => game(m));
    expect(addScore(full, game(4)).list.map((s) => s.moves)).toEqual([4, 5, 6, 7, 8]);
    expect(MAX_SCORES).toBe(5);
  });

  it('F2: a game outside the top five has no rank and changes nothing', () => {
    const full = [5, 6, 7, 8, 9].map((m) => game(m));
    expect(addScore(full, game(9, 2))).toEqual({ list: full, rank: null });
  });

  it('F1: recordScore loads, adds and saves under the setup key', () => {
    const config = { mode: 'hira-romaji', rows: ['a'], order: 'rows' };
    const saved = { [setupKey(config)]: [game(5)] };
    const store = { load: (k) => saved[k] ?? [], save: (k, list) => { saved[k] = list; } };
    expect(recordScore(store, config, game(6, 2))).toEqual({ list: [game(5), game(6, 2)], rank: 2 });
    expect(saved).toEqual({ [setupKey(config)]: [game(5), game(6, 2)] });
  });

  it('G1: the list length can be changed', () => {
    const five = [5, 6, 7, 8, 9].map((m) => game(m));
    expect(addScore(five, game(10), 10)).toEqual({ list: [...five, game(10)], rank: 6 });
  });
});

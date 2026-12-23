import { describe, it, expect } from 'vitest';
import { describeSetup, topBySetup } from './topScores.js';
import { ROWS } from '../kana/index.js';

const game = (setupKey, moves, seconds = 10) => ({ setupKey, moves, seconds, name: 'Aki' });

describe('topBySetup (I3)', () => {
  it('keeps the best 3 games of each setup, in the order given', () => {
    const list = [game('hira-romaji:a', 5), game('kata-romaji:a', 6), game('hira-romaji:a', 7), game('hira-romaji:a', 8), game('hira-romaji:a', 9)];
    expect(topBySetup(list)).toEqual([
      { setupKey: 'hira-romaji:a', games: [list[0], list[2], list[3]] },
      { setupKey: 'kata-romaji:a', games: [list[1]] },
    ]);
  });

  it('puts the setups with the most games first and stops at 10', () => {
    const once = ROWS.slice(0, 12).map((row) => game(`hira-romaji:${row}`, 5));
    const groups = topBySetup([...once, game('hira-kata:a', 6), game('hira-kata:a', 7)]);
    expect(groups).toHaveLength(10);
    expect(groups[0].setupKey).toBe('hira-kata:a');
  });

  it('is empty without games', () => expect(topBySetup([])).toEqual([]));
});

describe('describeSetup (I4)', () => {
  it('names the mode, up to 5 rows and the shuffle', () => {
    expect(describeSetup('hira-romaji:a:rows')).toEqual({ mode: 'Hiragana ↔ Romaji', rows: 'a row', order: 'shuffled rows' });
    expect(describeSetup('kata-romaji:a,ka,sa,ta,na:all')).toEqual({ mode: 'Katakana ↔ Romaji', rows: 'a, ka, sa, ta, na rows', order: 'full shuffle' });
  });

  it('marks scores from before the shuffle choice', () => {
    expect(describeSetup('hira-romaji:a').order).toBe('chart order');
  });

  it('counts more rows than that', () => {
    expect(describeSetup('hira-kata:a,ka,sa,ta,na,ha').rows).toBe('6 rows');
  });

  it('calls every row the mode has the whole chart', () => {
    expect(describeSetup(`kata-romaji:${ROWS.join(',')}`).rows).toBe('Whole chart');
    expect(describeSetup(`hira-romaji:${ROWS.slice(0, 26).join(',')}`).rows).toBe('Whole chart');
    expect(describeSetup(`kata-romaji:${ROWS.slice(0, 26).join(',')}`).rows).toBe('26 rows');
  });
});

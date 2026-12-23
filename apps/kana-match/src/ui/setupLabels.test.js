import { describe, it, expect } from 'vitest';
import { describeSetup } from './setupLabels.js';
import { ROWS } from '../kana/index.js';

describe('describeSetup (I4)', () => {
  it('names the mode, up to 5 rows and the shuffle', () => {
    expect(describeSetup('hira-romaji:a:rows')).toBe('Hiragana ↔ Romaji · a row · shuffled rows');
    expect(describeSetup('kata-romaji:a,ka,sa,ta,na:all')).toBe('Katakana ↔ Romaji · a, ka, sa, ta, na rows · whole board');
  });

  it('marks scores from before the shuffle choice', () => {
    expect(describeSetup('hira-romaji:a')).toMatch(/chart order$/);
  });

  it('counts more rows than that', () => {
    expect(describeSetup('hira-kata:a,ka,sa,ta,na,ha:rows')).toContain('· 6 rows ·');
  });

  it('calls every row the mode has the whole chart', () => {
    expect(describeSetup(`kata-romaji:${ROWS.join(',')}`)).toContain('whole chart');
    expect(describeSetup(`hira-romaji:${ROWS.slice(0, 26).join(',')}`)).toContain('whole chart');
    expect(describeSetup(`kata-romaji:${ROWS.slice(0, 26).join(',')}`)).toContain('26 rows');
  });
});

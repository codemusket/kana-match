import { describe, it, expect } from 'vitest';
import { getKana, ROWS } from './index.js';

describe('kana provider', () => {
  it('A1: has all 46 basic kana with hiragana, katakana and romaji', () => {
    const all = getKana();
    expect(all).toHaveLength(46);
    for (const k of all) {
      expect(k.hiragana).toMatch(/^[\u3040-\u309f]$/);
      expect(k.katakana).toMatch(/^[\u30a0-\u30ff]$/);
      expect(k.romaji).toMatch(/^[a-z]+$/);
    }
    expect(new Set(all.map((k) => k.romaji)).size).toBe(46);
  });

  it('A1: uses Hepburn readings', () => {
    const byRomaji = Object.fromEntries(getKana().map((k) => [k.romaji, k]));
    expect(byRomaji.shi.hiragana).toBe('し');
    expect(byRomaji.chi.katakana).toBe('チ');
    expect(byRomaji.tsu.hiragana).toBe('つ');
    expect(byRomaji.fu.katakana).toBe('フ');
    expect(byRomaji.n.hiragana).toBe('ん');
  });

  it('A2: groups kana by row', () => {
    expect(ROWS).toEqual(['a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa']);
    expect(getKana({ rows: ['a'] }).map((k) => k.romaji)).toEqual(['a', 'i', 'u', 'e', 'o']);
    expect(getKana({ rows: ['ya'] }).map((k) => k.romaji)).toEqual(['ya', 'yu', 'yo']);
    expect(getKana({ rows: ['wa'] }).map((k) => k.romaji)).toEqual(['wa', 'wo', 'n']);
    expect(getKana({ rows: ['a', 'ka'] })).toHaveLength(10);
  });
});

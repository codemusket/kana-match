import { describe, it, expect } from 'vitest';
import { getKana, ROWS, SECTIONS, VOWELS } from './index.js';

const BASIC = ['a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa'];
const romaji = (opts) => getKana(opts).map((k) => k.romaji);
const one = (id) => getKana().find((k) => k.id === id);

describe('kana provider', () => {
  it('A1: has all 46 basic kana with hiragana, katakana and romaji', () => {
    const basic = getKana({ rows: BASIC });
    expect(basic).toHaveLength(46);
    for (const k of basic) {
      expect(k.hiragana).toMatch(/^[\u3040-\u309f]$/);
      expect(k.katakana).toMatch(/^[\u30a0-\u30ff]$/);
      expect(k.romaji).toMatch(/^[a-z]+$/);
    }
  });

  it('A1: uses Hepburn readings', () => {
    expect(one('shi').hiragana).toBe('し');
    expect(one('chi').katakana).toBe('チ');
    expect(one('tsu').hiragana).toBe('つ');
    expect(one('fu').katakana).toBe('フ');
    expect(one('n').hiragana).toBe('ん');
  });

  it('A2: groups kana by row', () => {
    expect(romaji({ rows: ['a'] })).toEqual(['a', 'i', 'u', 'e', 'o']);
    expect(romaji({ rows: ['ya'] })).toEqual(['ya', 'yu', 'yo']);
    expect(getKana({ rows: ['a', 'ka'] })).toHaveLength(10);
  });

  it('H1/H9: four sections in chart order, original row keys first and unchanged', () => {
    expect(SECTIONS.map((s) => [s.title, s.rows])).toEqual([
      ['Basic', BASIC],
      ['Dakuten and handakuten', ['ga', 'za', 'da', 'ba', 'pa']],
      ['Combinations', ['kya', 'sha', 'cha', 'nya', 'hya', 'mya', 'rya', 'gya', 'ja', 'bya', 'pya']],
      ['Extra katakana', ['wi', 'kwa', 'tsa', 'ti', 'fa', 'di', 'va']],
    ]);
    expect(ROWS).toEqual(SECTIONS.flatMap((s) => s.rows));
    expect(SECTIONS.map((s) => getKana({ rows: s.rows }).length)).toEqual([46, 25, 36, 25]);
  });

  it('H2: every kana sits in its vowel column, and gaps stay gaps', () => {
    expect(VOWELS).toEqual(['a', 'i', 'u', 'e', 'o']);
    for (const k of getKana().filter((x) => x.id !== 'n')) expect(k.romaji.at(-1)).toBe(VOWELS[k.col]);
    expect(getKana({ rows: ['ya'] }).map((k) => k.col)).toEqual([0, 2, 4]);
  });

  it('H2: n is its own chart line inside the wa row', () => {
    expect(getKana({ rows: ['wa'] }).map((k) => [k.hiragana, k.line, k.col])).toEqual([['わ', 'w', 0], ['を', 'w', 4], ['ん', '', 0]]);
  });

  it('H3: shared readings, unique ids', () => {
    expect([one('ji'), one('di'), one('zu'), one('du'), one('o'), one('wo')].map((k) => [k.hiragana, k.romaji]))
      .toEqual([['じ', 'ji'], ['ぢ', 'ji'], ['ず', 'zu'], ['づ', 'zu'], ['お', 'o'], ['を', 'o']]);
    const ids = getKana().map((k) => k.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('hiragana and katakana are the same sound', () => {
    const toKatakana = (s) => s.replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
    for (const k of getKana({ kinds: ['hiragana'] })) expect(k.katakana).toBe(toKatakana(k.hiragana));
  });

  it('H5: asking for hiragana leaves out katakana-only sounds', () => {
    const kinds = ['hiragana', 'romaji'];
    expect(romaji({ rows: ['sha'], kinds })).toEqual(['sha', 'shu', 'sho']);
    expect(romaji({ rows: ['sha'], kinds: ['katakana', 'romaji'] })).toEqual(['sha', 'shu', 'she', 'sho']);
    expect(getKana({ rows: SECTIONS[3].rows, kinds })).toEqual([]);
  });
});

import { describe, it, expect } from 'vitest';
import { buildDeck, deckRows, rowsFor, PAIR_MODES } from './deck.js';
import { seededRandom } from './random.js';

describe('seededRandom', () => {
  it('B3: same seed gives same sequence, values in [0,1)', () => {
    const a = seededRandom(42), b = seededRandom(42), c = seededRandom(7);
    const seqA = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(seqA);
    expect([c(), c(), c()]).not.toEqual(seqA);
    seqA.forEach((v) => { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); });
  });
});

describe('buildDeck', () => {
  it('B1: exposes three pair modes', () => {
    expect(PAIR_MODES).toEqual(['hira-romaji', 'kata-romaji', 'hira-kata']);
  });

  it('B2: two cards per kana in chosen rows, unique ids', () => {
    const deck = buildDeck({ mode: 'hira-romaji', rows: ['a', 'ka'], random: seededRandom(1) });
    expect(deck).toHaveLength(20);
    expect(new Set(deck.map((c) => c.id)).size).toBe(20);
    const byPair = Object.groupBy(deck, (c) => c.pairId);
    expect(Object.keys(byPair)).toHaveLength(10);
    Object.values(byPair).forEach((cards) => expect(cards).toHaveLength(2));
  });

  it.each([
    ['hira-romaji', ['hiragana', 'romaji'], ['か', 'ka']],
    ['kata-romaji', ['katakana', 'romaji'], ['カ', 'ka']],
    ['hira-kata', ['hiragana', 'katakana'], ['か', 'カ']],
  ])('B1: %s pairs the right faces', (mode, kinds, faces) => {
    const deck = buildDeck({ mode, rows: ['ka'], random: seededRandom(1) });
    const pair = deck.filter((c) => c.pairId === 'ka');
    expect(pair.map((c) => c.kind).sort()).toEqual([...kinds].sort());
    expect(pair.map((c) => c.face).sort()).toEqual([...faces].sort());
    pair.forEach((c) => expect(c.romaji).toBe('ka'));
  });

  it('B3: seeded shuffle is deterministic and actually shuffles', () => {
    const opts = { mode: 'hira-romaji', rows: ['a', 'ka', 'sa'] };
    const d1 = buildDeck({ ...opts, random: seededRandom(5) }).map((c) => c.id);
    const d2 = buildDeck({ ...opts, random: seededRandom(5) }).map((c) => c.id);
    const d3 = buildDeck({ ...opts, random: seededRandom(6) }).map((c) => c.id);
    expect(d1).toEqual(d2);
    expect(d1).not.toEqual(d3);
  });

  it.each([
    ['hira-romaji', 'hiragana', 'romaji'],
    ['kata-romaji', 'katakana', 'romaji'],
    ['hira-kata', 'hiragana', 'katakana'],
  ])('B4: %s shuffles both lines of a row, each within itself', (mode, first, second) => {
    const deck = (seed) => deckRows(buildDeck({ mode, rows: ['a', 'ka'], random: seededRandom(seed) }));
    const chart = { a: ['a', 'i', 'u', 'e', 'o'], ka: ['ka', 'ki', 'ku', 'ke', 'ko'] };
    const seen = { [first]: new Set(), [second]: new Set() };
    for (let seed = 1; seed <= 10; seed++) {
      const rows = deck(seed);
      expect(rows.map((r) => [r.row, r.label])).toEqual([['a', 'a'], ['ka', 'k']]);
      for (const { row, sides } of rows) {
        expect(sides.map((s) => s.kind)).toEqual([first, second]);
        for (const { kind, cards } of sides) {
          const sounds = cards.map((c) => c.romaji);
          expect(sounds.toSorted()).toEqual(chart[row].toSorted());
          if (row === 'a') seen[kind].add(sounds.join());
        }
      }
    }
    expect(seen[first].size).toBeGreaterThan(5);
    expect(seen[second].size).toBeGreaterThan(5);
  });

  it('B4: the two lines of a row are shuffled independently', () => {
    const [a] = deckRows(buildDeck({ mode: 'hira-romaji', rows: ['a'], random: seededRandom(1) }));
    const [kana, answers] = a.sides.map((s) => s.cards.map((c) => c.romaji));
    expect(kana).not.toEqual(answers);
  });

  it('B4: the wa row, n included, is one row', () => {
    const rows = deckRows(buildDeck({ mode: 'hira-romaji', rows: ['wa'], random: seededRandom(1) }));
    expect(rows.map((r) => [r.label, r.sides.map((s) => s.cards.length)])).toEqual([['w', [3, 3]]]);
  });

  it('B4: "all" mixes rows and kinds over the whole board', () => {
    const opts = { mode: 'hira-romaji', rows: ['a', 'ka', 'sa'] };
    const all = buildDeck({ ...opts, order: 'all', random: seededRandom(1) });
    const byRow = buildDeck({ ...opts, random: seededRandom(1) });
    expect(all.map((c) => c.id).toSorted()).toEqual(byRow.map((c) => c.id).toSorted());
    expect(new Set(all.slice(0, 10).map((c) => c.row)).size).toBeGreaterThan(1);
    expect(new Set(all.slice(0, 10).map((c) => c.kind)).size).toBe(2);
  });

  it('H4: same readings share a pair in romaji modes, not between hiragana and katakana', () => {
    const pairs = (mode) => new Set(buildDeck({ mode, rows: ['za', 'da'], random: seededRandom(1) }).map((c) => c.pairId)).size;
    expect(pairs('hira-romaji')).toBe(8);
    expect(pairs('kata-romaji')).toBe(8);
    expect(pairs('hira-kata')).toBe(10);
  });

  it('H5: rowsFor keeps the rows a mode can play, in chart order', () => {
    expect(rowsFor('hira-romaji', ['fa', 'ka', 'sha', 'a'])).toEqual(['a', 'ka', 'sha']);
    expect(rowsFor('kata-romaji', ['fa', 'ka'])).toEqual(['ka', 'fa']);
    expect(buildDeck({ mode: 'hira-kata', rows: ['sha'] })).toHaveLength(6);
    expect(buildDeck({ mode: 'kata-romaji', rows: ['sha'] })).toHaveLength(8);
  });

  it('rejects unknown mode', () => {
    expect(() => buildDeck({ mode: 'nope', rows: ['a'] })).toThrow(/mode/);
  });

  it('defaults to Math.random', () => {
    expect(buildDeck({ mode: 'hira-kata', rows: ['a'] })).toHaveLength(10);
  });
});

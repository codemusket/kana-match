import { describe, it, expect } from 'vitest';
import { buildDeck, deckLines, PAIR_MODES } from './deck.js';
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
  ])('B4: %s gives a chart-order line then a shuffled line per row', (mode, top, bottom) => {
    const lines = deckLines(buildDeck({ mode, rows: ['a', 'ka'], random: seededRandom(1) }));
    expect(lines.map((l) => [l.row, l.kind])).toEqual([['a', top], ['a', bottom], ['ka', top], ['ka', bottom]]);
    const sounds = lines.map((l) => l.cards.map((c) => c.romaji));
    const a = ['a', 'i', 'u', 'e', 'o'], ka = ['ka', 'ki', 'ku', 'ke', 'ko'];
    expect(sounds[0]).toEqual(a);
    expect(sounds[2]).toEqual(ka);
    expect(sounds[1]).not.toEqual(a);
    expect([...sounds[1]].sort()).toEqual([...a].sort());
    expect([...sounds[3]].sort()).toEqual([...ka].sort());
  });

  it('rejects unknown mode', () => {
    expect(() => buildDeck({ mode: 'nope', rows: ['a'] })).toThrow(/mode/);
  });

  it('defaults to Math.random', () => {
    expect(buildDeck({ mode: 'hira-kata', rows: ['a'] })).toHaveLength(10);
  });
});

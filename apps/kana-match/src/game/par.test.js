import { describe, it, expect } from 'vitest';
import { buildDeck } from './deck.js';
import { flip, isWon, newGame, settle } from './engine.js';
import { expectedMoves, parFor } from './par.js';
import { seededRandom } from './random.js';
import { ROWS } from '../kana/index.js';

const config = (rows, order = 'rows', mode = 'hira-romaji') => ({ mode, rows, order });
const start = (c, random) => newGame(buildDeck({ ...c, random }), { sides: c.order !== 'all' });

// Plays by the real rules, never forgetting a card. Starts from the side with more unseen cards, where a seen match is likelier.
function perfectGame(c, random) {
  let g = start(c, random);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const isPair = (a, b) => a.pairId === b.pairId && a.kind !== b.kind;
  while (!isWon(g)) {
    const left = g.cards.filter((x) => !g.matched.includes(x.id));
    const seen = left.filter((x) => g.seen.includes(x.id));
    const unseen = left.filter((x) => !g.seen.includes(x.id));
    const known = seen.find((x) => seen.some((y) => isPair(x, y)));
    const { row } = unseen[0] ?? {};
    const sides = Object.values(Object.groupBy(unseen.filter((x) => x.row === row), (x) => x.kind));
    const first = known ?? pick(g.sides ? sides.toSorted((a, b) => b.length - a.length)[0] : unseen);
    const second = seen.find((x) => isPair(first, x))
      ?? pick(unseen.filter((x) => x !== first && (!g.sides || (x.row === row && x.kind !== first.kind))));
    g = settle(flip(flip(g, first.id), second.id));
  }
  return g;
}

describe('par (R1/R2)', () => {
  it.each([
    ['one row', config(['a'])],
    ['rows of different lengths', config(['a', 'ka', 'ya', 'kya'])],
    ['one row, whole board', config(['a'], 'all')],
    ['more rows, whole board', config(['a', 'ka', 'sa'], 'all')],
  ])('is what a perfect memory needs on average: %s', (_, c) => {
    const random = seededRandom(7);
    const games = Array.from({ length: 3000 }, () => perfectGame(c, random));
    const mean = games.reduce((sum, g) => sum + g.moves, 0) / games.length;
    expect(Math.abs(mean - expectedMoves(start(c, random)))).toBeLessThan(0.12);
    expect(games.every((g) => g.slips === 0)).toBe(true);
  });

  it('gives known pars, up to the whole chart', () => {
    expect(parFor(config(['a']))).toBe(7);
    expect(parFor(config(['a', 'ka']))).toBe(14);
    expect(parFor(config(['a', 'ka'], 'all'))).toBe(16);
    expect(parFor(config(ROWS, 'all'))).toBe(167);
    expect(parFor(config([]))).toBe(0);
  });
});

describe('moves still expected (R3)', () => {
  const after = (...ids) => ids.reduce((g, id) => flip(settle(g), id), start(config(['ya']), () => 0));

  it('is one move per pair once everything is known, and none at the end', () => {
    expect(expectedMoves(after('ya-hiragana', 'yu-romaji', 'yu-hiragana', 'yo-romaji', 'yo-hiragana', 'ya-romaji'))).toBe(3);
    expect(expectedMoves(after('ya-hiragana', 'ya-romaji', 'yu-hiragana', 'yu-romaji', 'yo-hiragana', 'yo-romaji'))).toBe(0);
  });

  it('a wasted move leaves as many as before', () => {
    const once = after('ya-hiragana', 'yu-romaji');
    const twice = after('ya-hiragana', 'yu-romaji', 'ya-hiragana', 'yu-romaji');
    expect(expectedMoves(twice)).toBe(expectedMoves(once));
  });

  it('H4: shared readings across rows still count down to none', () => {
    let g = start(config(['za', 'da']), () => 0);
    for (const id of ['ji-hiragana', 'di-romaji']) g = flip(g, id);
    expect(expectedMoves(g)).toBeLessThan(expectedMoves(start(config(['za', 'da']), () => 0)));
    for (const id of ['di-hiragana', 'ji-romaji']) g = flip(g, id);
    for (const r of ['za', 'zu', 'ze', 'zo', 'da', 'du', 'de', 'do']) g = flip(flip(g, `${r}-hiragana`), `${r}-romaji`);
    expect(isWon(g)).toBe(true);
    expect(expectedMoves(g)).toBe(0);
  });
});

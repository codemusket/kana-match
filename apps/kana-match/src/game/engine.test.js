import { describe, it, expect } from 'vitest';
import { newGame, flip, settle, isBlocked, isWon } from './engine.js';

const cards = [
  { id: 'a1', pairId: 'a', kind: 'hiragana' }, { id: 'a2', pairId: 'a', kind: 'romaji' },
  { id: 'i1', pairId: 'i', kind: 'hiragana' }, { id: 'i2', pairId: 'i', kind: 'romaji' },
];

describe('engine', () => {
  it('C1: starts face down with zero moves', () => {
    const g = newGame(cards);
    expect(g.faceUp).toEqual([]);
    expect(g.matched).toEqual([]);
    expect(g.moves).toBe(0);
    expect(g.pending).toBe(false);
    expect(isWon(g)).toBe(false);
  });

  it('C2/C5: matching pair stays up and counts a move', () => {
    let g = flip(newGame(cards), 'a1');
    expect(g.faceUp).toEqual(['a1']);
    expect(g.moves).toBe(0);
    g = flip(g, 'a2');
    expect(g.matched).toEqual(['a1', 'a2']);
    expect(g.faceUp).toEqual([]);
    expect(g.moves).toBe(1);
    expect(g.pending).toBe(false);
  });

  it('C3: mismatch is pending, blocks a third flip, settle turns both down', () => {
    let g = flip(flip(newGame(cards), 'a1'), 'i1');
    expect(g.faceUp).toEqual(['a1', 'i1']);
    expect(g.pending).toBe(true);
    expect(g.moves).toBe(1);
    expect(flip(g, 'i2')).toBe(g);
    g = settle(g);
    expect(g.faceUp).toEqual([]);
    expect(g.pending).toBe(false);
  });

  it('settle is a no-op when nothing is pending', () => {
    const g = newGame(cards);
    expect(settle(g)).toBe(g);
  });

  it('C4: flipping a face-up, matched or unknown card does nothing', () => {
    let g = flip(newGame(cards), 'a1');
    expect(flip(g, 'a1')).toBe(g);
    g = flip(g, 'a2');
    expect(flip(g, 'a1')).toBe(g);
    expect(flip(g, 'zz')).toBe(g);
  });

  it('H4: cards with the same reading are interchangeable, but two of a kind never match', () => {
    const ji = [
      { id: 'じ', pairId: 'ji', kind: 'hiragana' }, { id: 'ぢ', pairId: 'ji', kind: 'hiragana' },
      { id: 'ji1', pairId: 'ji', kind: 'romaji' }, { id: 'ji2', pairId: 'ji', kind: 'romaji' },
    ];
    expect(flip(flip(newGame(ji), 'じ'), 'ぢ')).toMatchObject({ matched: [], pending: true });
    expect(flip(flip(newGame(ji), 'ji1'), 'ji2')).toMatchObject({ matched: [], pending: true });
    let g = newGame(ji);
    for (const id of ['じ', 'ji2', 'ji1', 'ぢ']) g = flip(g, id);
    expect(isWon(g)).toBe(true);
  });

  it('C5a: with sides, a second card from the same side is ignored and free', () => {
    let g = flip(newGame(cards, { sides: true }), 'a1');
    expect(isBlocked(g, 'i1')).toBe(true);
    expect(isBlocked(g, 'a1')).toBe(false);
    expect(isBlocked(g, 'i2')).toBe(false);
    expect(flip(g, 'i1')).toBe(g);
    g = flip(g, 'i2');
    expect(g).toMatchObject({ faceUp: ['a1', 'i2'], moves: 1, pending: true });
    expect(isBlocked(g, 'i1')).toBe(false);
    g = flip(settle(g), 'i2');
    expect(isBlocked(g, 'a2')).toBe(true);
    expect(isBlocked(g, 'a1')).toBe(false);
  });

  it('C5a: matched cards are not blocked, and without sides nothing is', () => {
    let g = newGame(cards, { sides: true });
    for (const id of ['a1', 'a2', 'i1']) g = flip(g, id);
    expect(isBlocked(g, 'a1')).toBe(false);
    expect(isBlocked(flip(newGame(cards), 'a1'), 'i1')).toBe(false);
  });

  it('C6: won when every card is matched', () => {
    let g = newGame(cards);
    for (const id of ['a1', 'a2', 'i2', 'i1']) g = flip(g, id);
    expect(isWon(g)).toBe(true);
    expect(g.moves).toBe(2);
  });

  describe('M2: slips are misses a perfect memory never makes', () => {
    const play = (g, ...ids) => ids.reduce((cur, id) => flip(settle(cur), id), g);

    it('a miss between unseen cards is bad luck', () => {
      expect(play(newGame(cards), 'a1', 'i2').slips).toBe(0);
    });

    it('missing a match I had seen is a slip', () => {
      // i2 was seen in the first move, so i1 should have gone with it.
      expect(play(newGame(cards), 'a1', 'i2', 'i1', 'a2').slips).toBe(1);
    });

    it('picking a second card I had seen to be wrong is a slip', () => {
      const three = [...cards, { id: 'u1', pairId: 'u', kind: 'hiragana' }, { id: 'u2', pairId: 'u', kind: 'romaji' }];
      expect(play(newGame(three), 'a1', 'i2', 'u1', 'i2').slips).toBe(1);
    });

    it('starting from a seen card and guessing its match wrong is a slip', () => {
      const three = [...cards, { id: 'u1', pairId: 'u', kind: 'hiragana' }, { id: 'u2', pairId: 'u', kind: 'romaji' }];
      expect(play(newGame(three), 'a1', 'i2', 'a1', 'u2').slips).toBe(1);
      expect(play(newGame(three), 'a1', 'i2', 'a1', 'a2').slips).toBe(0); // guessed right: a pair
    });

    it('with sides, a pick from a row that holds no match is a slip', () => {
      const rows = [
        { id: 'za1', pairId: 'za', kind: 'hiragana', row: 'za' }, { id: 'ji1', pairId: 'ji', kind: 'hiragana', row: 'za' },
        { id: 'za2', pairId: 'za', kind: 'romaji', row: 'za' }, { id: 'ji2', pairId: 'ji', kind: 'romaji', row: 'za' },
        { id: 'da1', pairId: 'da', kind: 'hiragana', row: 'da' }, { id: 'di1', pairId: 'ji', kind: 'hiragana', row: 'da' },
        { id: 'da2', pairId: 'da', kind: 'romaji', row: 'da' }, { id: 'di2', pairId: 'ji', kind: 'romaji', row: 'da' },
      ];
      expect(play(newGame(rows, { sides: true }), 'za1', 'da2').slips).toBe(1);
      expect(play(newGame(rows, { sides: true }), 'za1', 'ji2').slips).toBe(0);
      expect(play(newGame(rows, { sides: true }), 'ji1', 'da2').slips).toBe(0); // the other "ji" is in that row
      expect(play(newGame(rows, { sides: true }), 'da1', 'di2', 'di1', 'di2', 'ji1', 'da2').slips).toBe(1); // it was, but is taken
      expect(play(newGame(rows), 'za1', 'da2').slips).toBe(0); // no rows on the whole board
    });

    it('R3: a card counts as seen once its move is complete', () => {
      const g = flip(newGame(cards), 'a1');
      expect(g.seen).toEqual([]);
      expect(flip(g, 'i2').seen).toEqual(['a1', 'i2']);
      expect(flip(g, 'a2').seen).toEqual(['a1', 'a2']);
    });

    it('finding a pair is never a slip', () => {
      expect(play(newGame(cards), 'a1', 'i2', 'i1', 'i2', 'a1', 'a2').slips).toBe(0);
    });

    it('a seen match that is already taken does not count', () => {
      const ji = [
        { id: 'じ', pairId: 'ji', kind: 'hiragana' }, { id: 'ぢ', pairId: 'ji', kind: 'hiragana' },
        { id: 'ji1', pairId: 'ji', kind: 'romaji' }, { id: 'ji2', pairId: 'ji', kind: 'romaji' }, ...cards,
      ];
      expect(play(newGame(ji), 'じ', 'ji1', 'ぢ', 'a2').slips).toBe(0);
    });
  });
});

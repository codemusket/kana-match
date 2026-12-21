import { describe, it, expect } from 'vitest';
import { newGame, flip, settle, isWon } from './engine.js';

const cards = [
  { id: 'a1', pairId: 'a' }, { id: 'a2', pairId: 'a' },
  { id: 'i1', pairId: 'i' }, { id: 'i2', pairId: 'i' },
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

  it('C6: won when every card is matched', () => {
    let g = newGame(cards);
    for (const id of ['a1', 'a2', 'i2', 'i1']) g = flip(g, id);
    expect(isWon(g)).toBe(true);
    expect(g.moves).toBe(2);
  });
});

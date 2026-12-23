import { describe, it, expect } from 'vitest';
import { breakdown, maxPoints, pointsFor } from './points.js';
import { ROWS } from '../kana/index.js';

const points = (setupKey, moves, seconds) => pointsFor({ setupKey, moves, seconds });

describe('points (P1-P3)', () => {
  it('gives 100 a pair, less 10 a miss and 1 a second', () => {
    expect(points('hira-romaji:a,ka:rows', 10, 0)).toBe(1000);
    expect(points('hira-romaji:a,ka:rows', 13, 45)).toBe(925);
  });

  it('gives double for the whole board, and half for the older chart order', () => {
    expect(points('hira-romaji:a,ka:all', 13, 45)).toBe(1925);
    expect(points('hira-romaji:a,ka', 13, 45)).toBe(425);
  });

  it('counts the pairs the mode really has', () => {
    expect(points('hira-romaji:sha:rows', 3, 0)).toBe(300);
    expect(points('kata-romaji:sha:rows', 4, 0)).toBe(400);
  });

  it('never goes below 10 a pair, nor above a perfect game', () => {
    expect(points('hira-romaji:a:rows', 500, 9000)).toBe(50);
    expect(points('hira-romaji:a:rows', 1, 0)).toBe(500);
  });

  it('says what a setup is worth at most', () => {
    expect(maxPoints(`hira-romaji:${ROWS.join()}:all`)).toBe(20800);
  });

  it('breaks a score down', () => {
    expect(breakdown({ setupKey: 'hira-romaji:a:rows', moves: 7, seconds: 20 }))
      .toEqual({ pairs: 5, max: 500, misses: 2, missCost: 20, timeCost: 20, points: 460 });
  });
});

describe('live points (P7)', () => {
  const setupKey = 'hira-romaji:a,ka:rows';
  it('counts the pairs found so far, less misses and time, and ends on the final points', () => {
    const live = (found, moves, seconds) => breakdown({ setupKey, moves, seconds }, found).points;
    expect(live(0, 0, 0)).toBe(0);
    expect(live(0, 2, 9)).toBe(0); // never negative
    expect(live(3, 5, 12)).toBe(268);
    expect(live(10, 13, 45)).toBe(points(setupKey, 13, 45));
  });
});

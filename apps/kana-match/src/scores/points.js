// What a finished game is worth. The shared board does the same sum in SQL (db/shared-scores-4-points.sql);
// a database test keeps the two equal, so change them together.
import { countPairs } from '../game/deck.js';

export const PER_PAIR = { rows: 100, all: 200, chart: 50 };
export const PER_MISS = 10;
export const PER_SECOND = 1;
const MIN_PER_PAIR = 10;

// Keys without an order are from before the shuffle choice, when kana lay in chart order.
export function parseSetupKey(setupKey) {
  const [mode, rows, order = 'chart'] = setupKey.split(':');
  return { mode, rows: rows.split(','), order };
}

const pairsIn = (setupKey) => {
  const { mode, rows } = parseSetupKey(setupKey);
  return countPairs(mode, rows);
};

const perPair = (setupKey) => PER_PAIR[parseSetupKey(setupKey).order];

export const maxPoints = (setupKey) => pairsIn(setupKey) * perPair(setupKey);

// During play, `pairs` is the pairs found so far.
export function breakdown({ setupKey, moves, seconds }, pairs = pairsIn(setupKey)) {
  const max = pairs * perPair(setupKey);
  const misses = Math.max(moves - pairs, 0);
  const missCost = misses * PER_MISS;
  const timeCost = seconds * PER_SECOND;
  return { pairs, max, misses, missCost, timeCost, points: Math.max(max - missCost - timeCost, pairs * MIN_PER_PAIR) };
}

export const pointsFor = (game) => breakdown(game).points;

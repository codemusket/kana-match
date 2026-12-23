// High score rules. A saved score is { moves, seconds, date } with date as an ISO string; its points follow
// from those and its setup, so they are worked out here and never stored.
// A ScoreStore is any object with load(key) -> score[], loadAll() -> [{ setupKey, list }] and save(key, score[]).
import { pointsFor } from './points.js';

export const MAX_SCORES = 5;

export const setupKey = ({ mode, rows, order }) => `${mode}:${rows.join(',')}:${order}`;

const withPoints = (key, score) => ({ ...score, setupKey: key, points: pointsFor({ ...score, setupKey: key }) });
const ranked = (list) => list.toSorted((a, b) => b.points - a.points || Date.parse(a.date) - Date.parse(b.date));

// Returns the new list and the score's 1-based rank, or rank null when it misses the list.
export function addScore(list, score, max = MAX_SCORES) {
  const worse = list.findIndex((s) => score.points > s.points);
  const at = worse === -1 ? list.length : worse;
  if (at >= max) return { list, rank: null };
  return { list: list.toSpliced(at, 0, score).slice(0, max), rank: at + 1 };
}

// The best games over all setups.
export const bestGames = (store) =>
  ranked(store.loadAll().flatMap(({ setupKey: key, list }) => list.map((s) => withPoints(key, s)))).slice(0, MAX_SCORES);

// Saves the score with its setup, and returns the best games over all setups with this one's rank among them.
export function recordScore(store, config, score) {
  const key = setupKey(config);
  const scored = withPoints(key, score);
  const best = addScore(bestGames(store), scored); // before saving, so a win still shows when storage is blocked
  const own = ranked(store.load(key).map((s) => withPoints(key, s)));
  store.save(key, addScore(own, scored).list.map(({ moves, seconds, date }) => ({ moves, seconds, date })));
  return best;
}

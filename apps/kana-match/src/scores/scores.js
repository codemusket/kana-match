// High score rules. A score is { moves, seconds, date } with date as an ISO string.
// A ScoreStore is any object with load(key) -> score[] and save(key, score[]).
export const MAX_SCORES = 5;

// Keys without an order are from before the shuffle choice, when kana lay in chart order.
export const setupKey = ({ mode, rows, order }) => `${mode}:${rows.join(',')}:${order}`;

const beats = (a, b) => a.moves < b.moves || (a.moves === b.moves && a.seconds < b.seconds);

// Returns the new list and the score's 1-based rank, or rank null when it misses the list.
export function addScore(list, score, max = MAX_SCORES) {
  const worse = list.findIndex((s) => beats(score, s));
  const at = worse === -1 ? list.length : worse;
  if (at >= max) return { list, rank: null };
  return { list: list.toSpliced(at, 0, score).slice(0, max), rank: at + 1 };
}

export function recordScore(store, config, score) {
  const key = setupKey(config);
  const result = addScore(store.load(key), score);
  store.save(key, result.list);
  return result;
}

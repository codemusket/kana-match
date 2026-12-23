// ScoreStore backed by localStorage. Prefixed because all github.io project pages share one origin.
const PREFIX = 'kana-match:scores:v1:';

const isScore = (s) =>
  Number.isInteger(s?.moves) && Number.isInteger(s.seconds) && !Number.isNaN(Date.parse(s.date));

// Storage is looked up lazily: merely reading window.localStorage can throw when it is blocked.
export function createLocalScoreStore(getStorage = () => window.localStorage) {
  const load = (key) => {
    try {
      const list = JSON.parse(getStorage().getItem(PREFIX + key));
      return Array.isArray(list) ? list.filter(isScore) : [];
    } catch {
      return [];
    }
  };
  return {
    load,
    loadAll() {
      try {
        return Object.keys(getStorage())
          .filter((k) => k.startsWith(PREFIX))
          .map((k) => k.slice(PREFIX.length))
          .map((setupKey) => ({ setupKey, list: load(setupKey) }));
      } catch {
        return [];
      }
    },
    save(key, list) {
      try {
        getStorage().setItem(PREFIX + key, JSON.stringify(list));
      } catch {
        // Blocked or full storage must never break a win; the score just isn't kept.
      }
    },
  };
}

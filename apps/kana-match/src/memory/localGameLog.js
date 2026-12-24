import { PAIR_MODES, countPairs } from '../game/deck.js';
import { parseSetupKey } from '../scores/points.js';

// GameLog backed by localStorage. Prefixed because all github.io project pages share one origin.
// v1 games counted fewer kinds of slip, so they can't be compared with these.
const KEY = 'kana-match:games:v2';

// Only boards this version can still build: an unknown mode or row has no size to compare.
function isBoard(setupKey) {
  if (!/^[^:]+:[^:]+:(rows|all)$/.test(setupKey)) return false;
  const { mode, rows } = parseSetupKey(setupKey);
  return PAIR_MODES.includes(mode) && countPairs(mode, rows) > 0;
}

const isGame = (g) =>
  Number.isInteger(g?.slips) && g.slips >= 0 && !Number.isNaN(Date.parse(g.date)) && isBoard(g.setupKey);

export function createLocalGameLog(getStorage = () => window.localStorage) {
  return {
    load() {
      try {
        const games = JSON.parse(getStorage().getItem(KEY));
        return Array.isArray(games) ? games.filter(isGame) : [];
      } catch {
        return [];
      }
    },
    save(games) {
      try {
        getStorage().setItem(KEY, JSON.stringify(games));
      } catch {
        // Blocked or full storage must never break a win; the game just isn't logged.
      }
    },
  };
}

// How the player's memory develops over finished games. A logged game is { setupKey, slips, date }, date as an
// ISO string; its perfection follows from those, so it is worked out here and never stored.
// A GameLog is any object with load() -> game[] (oldest first) and save(game[]).
import { countPairs } from '../game/deck.js';
import { perfection } from '../game/perfection.js';
import { parseSetupKey } from '../scores/points.js';
import { setupKey } from '../scores/scores.js';

export const MAX_GAMES = 500;
const SHOWN = 20;
const MAX_COMPARED = 5;
const MIN_COMPARED = 3; // fewer on each side would be mostly luck

const ORDER_NAMES = { rows: 'shuffled rows', all: 'whole board' };
const SIZES = [
  [5, 'up to 5 pairs'],
  [10, '6 to 10 pairs'],
  [20, '11 to 20 pairs'],
  [50, '21 to 50 pairs'],
  [Infinity, 'over 50 pairs'],
];

const pairsIn = ({ mode, rows }) => countPairs(mode, rows);
// Boards of one kind are about equally hard to remember, so only those are compared.
const boardOf = (setup) => `${SIZES.find(([max]) => pairsIn(setup) <= max)[1]}, ${ORDER_NAMES[setup.order]}`;
const average = (list) => Math.round(list.reduce((sum, v) => sum + v, 0) / list.length);

// Adds the finished game to the log and returns all games, also when they can't be stored.
export function logGame(log, config, { slips, date }) {
  const games = [...log.load(), { setupKey: setupKey(config), slips, date }].slice(-MAX_GAMES);
  log.save(games);
  return games;
}

function trendOf(values) {
  const count = Math.min(Math.floor(values.length / 2), MAX_COMPARED);
  if (count < MIN_COMPARED) return { needed: 2 * MIN_COMPARED - values.length };
  return { needed: 0, count, before: average(values.slice(0, count)), now: average(values.slice(-count)) };
}

// Perfection in the latest games on boards like the one in `config`, oldest first.
export function progressFor(games, config) {
  const board = boardOf(config);
  const values = games
    .map((g) => ({ slips: g.slips, setup: parseSetupKey(g.setupKey) }))
    .filter(({ setup }) => boardOf(setup) === board)
    .slice(-SHOWN)
    .map(({ slips, setup }) => perfection(pairsIn(setup), slips));
  return { board, values, trend: trendOf(values) };
}

// Par: the moves a player who forgets nothing needs on average. Worked out exactly, one move at a time:
// they turn an unseen card and take its match if they have seen it, otherwise they try another unseen card.
import { buildDeck } from './deck.js';
import { newGame } from './engine.js';

function memoize(fn) {
  const known = new Map();
  return (...args) => {
    const key = args.join();
    if (!known.has(key)) known.set(key, fn(...args));
    return known.get(key);
  };
}

const chance = (part, whole, moves) => (part === 0 ? 0 : (part / whole) * moves());

// Any card can hold any match. `hidden` pairs have no card seen yet, `half` pairs have one.
const anywhere = memoize((hidden, half) => {
  const unseen = 2 * hidden + half;
  if (unseen === 0) return 0;
  const others = unseen - 1;
  return 1
    + chance(half, unseen, () => anywhere(hidden, half - 1)) // its match was seen: a pair
    + chance(2 * hidden, unseen, () => (
      chance(1, others, () => anywhere(hidden - 1, half)) // a lucky pair
      + chance(half, others, () => 1 + anywhere(hidden - 1, half)) // the match of a seen card: a pair next move
      + chance(2 * hidden - 2, others, () => anywhere(hidden - 2, half + 2))));
});

// The match is on the other side of the same kana row. `near` pairs have only their card on the side of the
// first flip seen, `far` pairs only the other one.
const fromNear = (hidden, near, far) => 1
  + chance(far, hidden + far, () => inRow(hidden, near, far - 1))
  + chance(hidden, hidden + far, () => (
    chance(1, hidden + near, () => inRow(hidden - 1, near, far))
    + chance(near, hidden + near, () => 1 + inRow(hidden - 1, near, far))
    + chance(hidden - 1, hidden + near, () => inRow(hidden - 2, near + 1, far + 1))));

const inRow = memoize((hidden, a, b) => {
  if (hidden + a + b === 0) return 0;
  // A side with nothing left to turn can't go first.
  return Math.min(hidden + b ? fromNear(hidden, a, b) : Infinity, hidden + a ? fromNear(hidden, b, a) : Infinity);
});

// How much is known of each pair still to find: [seen on the first side, seen on the other], and its row.
function openPairs(g) {
  const left = g.cards.filter((c) => !g.matched.includes(c.id)).map((c) => ({ ...c, seen: g.seen.includes(c.id) }));
  return Object.values(Object.groupBy(left, (c) => c.pairId)).flatMap((cards) => {
    // Several cards can share a reading. Those already seen go together.
    const [first, second] = Object.values(Object.groupBy(cards, (c) => c.kind))
      .map((side) => side.toSorted((x, y) => y.seen - x.seen));
    return first.map((c, i) => ({ row: c.row, seen: [c.seen, second[i].seen] }));
  });
}

// The moves a perfect memory still needs on average, given the cards seen so far.
export function expectedMoves(g) {
  const pairs = openPairs(g);
  const count = (list, a, b) => list.filter(({ seen }) => seen[0] === a && seen[1] === b).length;
  const known = count(pairs, true, true); // one move each
  if (!g.sides) return known + anywhere(count(pairs, false, false), count(pairs, true, false) + count(pairs, false, true));
  return Object.values(Object.groupBy(pairs, (p) => p.row)).reduce((sum, row) =>
    sum + inRow(count(row, false, false), count(row, true, false), count(row, false, true)), known);
}

export const parOf = (g) => Math.round(expectedMoves({ ...g, matched: [], seen: [] }));

export const parFor = (config) => parOf(newGame(buildDeck(config), { sides: config.order !== 'all' }));

// Where the game is heading against par; after the last pair, the result against par.
export const againstPar = (g) => Math.round(g.moves + expectedMoves(g)) - parOf(g);

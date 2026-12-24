// Pure memory-game rules. State is immutable; every function returns new state
// (or the same object when the action is ignored).

// With `sides`, a pair always takes one card of each kind from two visibly separate sides.
export function newGame(cards, { sides = false } = {}) {
  return { cards, sides, faceUp: [], matched: [], seen: [], moves: 0, slips: 0, pending: false };
}

const cardOf = (g, id) => g.cards.find((c) => c.id === id);
const isPair = (a, b) => a.pairId === b.pairId && a.kind !== b.kind;

// A card that cannot match the one just flipped, because it is on the same side.
export function isBlocked(g, id) {
  if (!g.sides || g.faceUp.length !== 1 || g.faceUp[0] === id || g.matched.includes(id)) return false;
  return cardOf(g, g.faceUp[0]).kind === cardOf(g, id).kind;
}

// A miss that a perfect memory never makes: it only guesses between new cards, and only where a match can be.
function isSlip(g, first, second) {
  if (g.seen.includes(first) || g.seen.includes(second)) return true;
  const matches = g.cards.filter((c) => !g.matched.includes(c.id) && isPair(cardOf(g, first), c));
  return matches.some((c) => g.seen.includes(c.id))
    || (g.sides && !matches.some((c) => c.row === cardOf(g, second).row));
}

// Cards count as seen once their move is complete.
const see = (g, ...ids) => [...new Set([...g.seen, ...ids])];

export function flip(g, id) {
  if (g.pending || !cardOf(g, id) || g.faceUp.includes(id) || g.matched.includes(id) || isBlocked(g, id)) return g;
  if (g.faceUp.length === 0) return { ...g, faceUp: [id] };

  const [first] = g.faceUp;
  const moves = g.moves + 1;
  if (isPair(cardOf(g, first), cardOf(g, id))) {
    return { ...g, faceUp: [], matched: [...g.matched, first, id], seen: see(g, first, id), moves };
  }
  return { ...g, faceUp: [first, id], seen: see(g, first, id), moves, slips: g.slips + (isSlip(g, first, id) ? 1 : 0), pending: true };
}

export function settle(g) {
  return g.pending ? { ...g, faceUp: [], pending: false } : g;
}

export const isWon = (g) => g.matched.length === g.cards.length;

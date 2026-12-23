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

// A miss the player could have avoided: a matching card had been seen, or the second card itself had.
function isSlip(g, first, second) {
  const matchSeen = g.seen.some((id) => !g.matched.includes(id) && isPair(cardOf(g, first), cardOf(g, id)));
  return matchSeen || g.seen.includes(second);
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

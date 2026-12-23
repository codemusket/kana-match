import { useEffect, useState } from 'react';
import { buildDeck, deckLines } from '../game/deck.js';
import { newGame, flip, settle, isWon } from '../game/engine.js';
import Card from './Card.jsx';

const start = (config, random) => newGame(buildDeck({ ...config, random }));

export default function Game({ config, random, onExit, mismatchDelay = 900 }) {
  const [game, setGame] = useState(() => start(config, random));

  useEffect(() => {
    if (!game.pending) return undefined;
    const t = setTimeout(() => setGame(settle), mismatchDelay);
    return () => clearTimeout(t);
  }, [game.pending, mismatchDelay]);

  const won = isWon(game);
  const stateOf = (id) => (game.matched.includes(id) ? 'matched' : game.faceUp.includes(id) ? 'up' : 'down');

  return (
    <section className="game">
      <header className="hud">
        <span>Moves: {game.moves}</span>
        <span>Pairs: {game.matched.length / 2} / {game.cards.length / 2}</span>
        {!won && <button className="btn" onClick={onExit}>Change setup</button>}
      </header>
      <div className="board">
        {config.rows.map((row) => (
          <div key={row} className="board__row">
            {deckLines(game.cards).filter((l) => l.row === row).map((l) => (
              <div key={l.kind} className="board__line" role="group" aria-label={`${row} row, ${l.kind}`}>
                {l.cards.map((c) => (
                  <Card key={c.id} card={c} state={stateOf(c.id)} onFlip={(id) => setGame((g) => flip(g, id))} />
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
      {won && (
        <div className="win" role="dialog" aria-labelledby="win-title">
          <h2 id="win-title">やった！ You did it!</h2>
          <p>All pairs in {game.moves} moves.</p>
          <button className="btn btn--primary" onClick={() => setGame(start(config, random))}>Play again</button>
          <button className="btn" onClick={onExit}>Change setup</button>
        </div>
      )}
    </section>
  );
}

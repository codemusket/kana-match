import { useEffect, useState } from 'react';
import { VOWELS } from '../kana/index.js';
import { buildDeck, deckLines } from '../game/deck.js';
import { newGame, flip, settle, isWon } from '../game/engine.js';
import Card from './Card.jsx';
import HighScores from './HighScores.jsx';
import SharedBoard from './SharedBoard.jsx';
import { setupKey } from '../scores/scores.js';
import { formatTime } from './formatTime.js';

const NO_SCORES = { list: [], rank: null };
const secondsSince = (t) => Math.floor((Date.now() - t) / 1000);

const start = (config, random) => newGame(buildDeck({ ...config, random }));

export default function Game({ config, random, onExit, onWin = () => NO_SCORES, sharedScores = null, mismatchDelay = 900 }) {
  const [game, setGame] = useState(() => start(config, random));
  const [startedAt, setStartedAt] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [scores, setScores] = useState(NO_SCORES);
  const won = isWon(game);

  useEffect(() => {
    if (!game.pending) return undefined;
    const t = setTimeout(() => setGame(settle), mismatchDelay);
    return () => clearTimeout(t);
  }, [game.pending, mismatchDelay]);

  useEffect(() => {
    if (startedAt === null || won) return undefined;
    const t = setInterval(() => setSeconds(secondsSince(startedAt)), 250);
    return () => clearInterval(t);
  }, [startedAt, won]);

  const onFlip = (id) => {
    const next = flip(game, id);
    if (next === game) return;
    setGame(next);
    const began = startedAt ?? Date.now();
    setStartedAt(began);
    if (isWon(next)) {
      const total = secondsSince(began);
      setSeconds(total);
      setScores(onWin({ moves: next.moves, seconds: total }));
    }
  };

  const playAgain = () => {
    setGame(start(config, random));
    setStartedAt(null);
    setSeconds(0);
    setScores(NO_SCORES);
  };

  const stateOf = (id) => (game.matched.includes(id) ? 'matched' : game.faceUp.includes(id) ? 'up' : 'down');

  return (
    <section className="game">
      <header className="hud">
        <span>Moves: {game.moves}</span>
        <span>Pairs: {game.matched.length / 2} / {game.cards.length / 2}</span>
        <span>Time: {formatTime(seconds)}</span>
        {!won && <button className="btn" onClick={onExit}>Change setup</button>}
      </header>
      <div className="board">
        <div className="board__row board__head" aria-hidden="true">
          <div className="board__line" data-testid="vowels">{VOWELS.map((v) => <span key={v}>{v}</span>)}</div>
        </div>
        {deckLines(game.cards).map(({ row, label, sides }) => (
          <div key={`${row}/${label}`} className="board__row">
            <span className="board__consonant" data-testid="consonant" aria-hidden="true">{label}</span>
            {sides.map(({ kind, cards }) => (
              <div key={kind} className="board__line" role="group" aria-label={`${row} row, ${kind}`}>
                {cards.map((c) => (
                  <Card key={c.id} card={c} state={stateOf(c.id)} onFlip={onFlip} />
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
          <button className="btn btn--primary" onClick={playAgain}>Play again</button>
          <button className="btn" onClick={onExit}>Change setup</button>
          <div className="win__boards">
            {sharedScores && (
              <SharedBoard api={sharedScores} setupKey={setupKey(config)} result={{ moves: game.moves, seconds }} />
            )}
            <HighScores {...scores} />
          </div>
        </div>
      )}
    </section>
  );
}

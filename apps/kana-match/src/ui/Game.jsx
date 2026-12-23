import { useEffect, useMemo, useState } from 'react';
import { buildDeck, deckRows } from '../game/deck.js';
import { newGame, flip, settle, isBlocked, isWon } from '../game/engine.js';
import { againstPar, parOf } from '../game/par.js';
import { perfection } from '../game/perfection.js';
import Card from './Card.jsx';
import Dial, { slipsText } from './Dial.jsx';
import HighScores from './HighScores.jsx';
import Memory from './Memory.jsx';
import SharedBoard from './SharedBoard.jsx';
import { setupKey } from '../scores/scores.js';
import { breakdown } from '../scores/points.js';
import { formatPar } from './formatPar.js';
import { formatPoints } from './formatPoints.js';
import { formatTime } from './formatTime.js';

const NO_SCORES = { list: [], rank: null };
const secondsSince = (t) => Math.floor((Date.now() - t) / 1000);

const KIND_NAMES = { hiragana: 'Hiragana', katakana: 'Katakana', romaji: 'Romaji' };
const SIDES = ['kana', 'answers'];

// How a finished game got its points.
function Points({ result }) {
  const { pairs, max, misses, missCost, timeCost, points } = breakdown(result);
  return (
    <>
      <p className="win__points">{formatPoints(points)}</p>
      <p className="win__sum">
        {`${pairs} pairs +${max}, ${misses} ${misses === 1 ? 'miss' : 'misses'} −${missCost}, ${formatTime(result.seconds)} −${timeCost}`}
        {points > max - missCost - timeCost && ` (${points} is the minimum)`}
      </p>
    </>
  );
}

const start = (config, random) => newGame(buildDeck({ ...config, random }), { sides: config.order !== 'all' });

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
      setScores(onWin({ moves: next.moves, seconds: total, slips: next.slips }));
    }
  };

  const playAgain = () => {
    setGame(start(config, random));
    setStartedAt(null);
    setSeconds(0);
    setScores(NO_SCORES);
  };

  const result = { setupKey: setupKey(config), moves: game.moves, seconds };
  const par = useMemo(() => parOf(game), [game.cards]);
  const standing = useMemo(() => againstPar(game), [game]);
  const verdict = standing === 0 ? `right on par (${par})` : `${formatPar(standing)} par (${par})`;
  const live = breakdown(result, game.matched.length / 2).points;
  const perfect = perfection(game.cards.length / 2, game.slips);

  const stateOf = (id) => {
    if (game.matched.includes(id)) return 'matched';
    if (game.faceUp.includes(id)) return 'up';
    return isBlocked(game, id) ? 'blocked' : 'down';
  };
  const renderCard = (c, side) => <Card key={c.id} card={c} side={side} state={stateOf(c.id)} onFlip={onFlip} />;
  const rows = deckRows(game.cards);
  const flippedKind = game.faceUp.length === 1 ? game.cards.find((c) => c.id === game.faceUp[0]).kind : null;
  const sideState = (kind) => {
    if (flippedKind === null) return '';
    return kind === flippedKind ? ' side--off' : ' side--next';
  };

  return (
    <section className="game">
      <header className="hud">
        {!won && (
          <div className="hud__score">
            <b data-testid="live-points">{formatPoints(live)}</b>
            <span data-testid="par">Par {par}: <b>{formatPar(standing)}</b></span>
          </div>
        )}
        <span>Moves: {game.moves}</span>
        <span>Pairs: {game.matched.length / 2} / {game.cards.length / 2}</span>
        <span>Time: {formatTime(seconds)}</span>
        {!won && <Dial value={perfect} />}
        {!won && <button className="btn" onClick={onExit}>Change setup</button>}
      </header>
      {config.order === 'all' ? (
        <div className="board__all" role="group" aria-label="all cards">{game.cards.map((c) => renderCard(c))}</div>
      ) : (
        <div className="board">
          <div className="board__row board__sides">
            {rows[0].sides.map(({ kind }, i) => (
              <span key={kind} data-testid="side" className={`side side--${SIDES[i]}${sideState(kind)}`}>{KIND_NAMES[kind]}</span>
            ))}
          </div>
          {rows.map(({ row, label, sides }) => (
            <div key={row} className="board__row">
              <span className="board__label" data-testid="row-label" aria-hidden="true">{label}</span>
              {sides.map(({ kind, cards }, i) => (
                <div key={kind} className={`board__line board__line--${SIDES[i]}`} role="group" aria-label={`${row} row, ${kind}`}>
                  {cards.map((c) => renderCard(c, SIDES[i]))}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      {won && (
        <div className="win" role="dialog" aria-labelledby="win-title">
          <h2 id="win-title">やった！ You did it!</h2>
          <p>{`All pairs in ${game.moves} moves, ${verdict}.`}</p>
          <Points result={result} />
          <Dial value={perfect} large />
          <p className="win__sum">{slipsText(game.slips)}</p>
          <button className="btn btn--primary" onClick={playAgain}>Play again</button>
          <button className="btn" onClick={onExit}>Change setup</button>
          <div className="win__boards">
            {scores.progress && <Memory progress={scores.progress} />}
            {sharedScores && <SharedBoard api={sharedScores} result={result} />}
            <HighScores list={scores.list} rank={scores.rank} />
          </div>
        </div>
      )}
    </section>
  );
}

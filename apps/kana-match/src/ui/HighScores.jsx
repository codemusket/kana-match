import { useId } from 'react';
import { formatPoints } from './formatPoints.js';
import { formatTime } from './formatTime.js';
import { describeSetup } from './setupLabels.js';

const formatDate = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

// Scores with a name (the shared board) lead with it; my own scores end with their date.
export default function HighScores({ list, rank = null, title = 'Your best games' }) {
  const titleId = useId();
  if (list.length === 0) return null;
  return (
    <section className="scores" aria-labelledby={titleId}>
      <h3 id={titleId}>{title}</h3>
      <ol>
        {list.map((s, i) => (
          <li key={i} className={i + 1 === rank ? 'scores__current' : undefined}>
            {s.name && <><span className="scores__name">{s.name}</span>{' '}</>}
            <span className="scores__points">{formatPoints(s.points)}</span>{' '}
            <span className="scores__how">{describeSetup(s.setupKey)}</span>{' '}
            <span className="scores__how">
              {s.moves} moves · {formatTime(s.seconds)}
              {!s.name && <> · <time dateTime={s.date}>{formatDate(s.date)}</time></>}
            </span>
            {i + 1 === rank && <span className="scores__tag"> this game</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}

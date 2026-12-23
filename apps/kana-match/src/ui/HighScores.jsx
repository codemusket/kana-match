import { formatTime } from './formatTime.js';

const formatDate = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

export default function HighScores({ list, rank = null }) {
  if (list.length === 0) return null;
  return (
    <section className="scores" aria-labelledby="scores-title">
      <h3 id="scores-title">Best games</h3>
      <ol>
        {list.map((s, i) => (
          <li key={i} className={i + 1 === rank ? 'scores__current' : undefined}>
            <span className="scores__moves">{s.moves} moves</span>{' '}
            <span className="scores__time">{formatTime(s.seconds)}</span>{' '}
            <time dateTime={s.date}>{formatDate(s.date)}</time>
            {i + 1 === rank && <span className="scores__tag"> this game</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}

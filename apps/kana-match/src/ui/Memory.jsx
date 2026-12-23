const WIDTH = 320;
const TOP = 8;
const HEIGHT = 80;
const LEFT = 40;
const RIGHT = WIDTH - 10;
const STEADY = 5; // a smaller change is as likely luck

const y = (value) => TOP + HEIGHT * (1 - value / 100);
const x = (i, count) => (count === 1 ? (LEFT + RIGHT) / 2 : LEFT + 8 + ((RIGHT - LEFT - 16) * i) / (count - 1));

function verdict({ before, now }) {
  if (Math.abs(now - before) < STEADY) return `Your memory is holding steady at ${now}%`;
  return now > before
    ? `Your memory is improving: ${before}% → ${now}%`
    : `Your memory slipped a little: ${before}% → ${now}%`;
}

function describe(values) {
  const list = values.map((v) => `${v}%`).join(', ');
  return values.length === 1 ? `Perfection of your last game: ${list}` : `Perfection of your last ${values.length} games, oldest first: ${list}`;
}

// The player's perfection over past games on similar boards, and whether it is going up.
export default function Memory({ progress: { values, trend, board } }) {
  if (values.length === 0) return null;
  const points = values.map((v, i) => [x(i, values.length), y(v)]);
  return (
    <section className="scores memory" aria-labelledby="memory-title">
      <h3 id="memory-title">Your memory</h3>
      {trend.needed > 0 ? (
        <p>{trend.needed} more {trend.needed === 1 ? 'game' : 'games'} on boards like this to see if you are improving.</p>
      ) : (
        <>
          <p className="memory__verdict">{verdict(trend)}</p>
          <p className="memory__note">Average of the first {trend.count} and the latest {trend.count} games shown.</p>
        </>
      )}
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT + 2 * TOP}`} role="img" aria-label={describe(values)}>
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line className="memory__grid" x1={LEFT} x2={RIGHT} y1={y(v)} y2={y(v)} />
            <text className="memory__axis" x={LEFT - 6} y={y(v) + 4} textAnchor="end">{v}%</text>
          </g>
        ))}
        <polyline className="memory__line" points={points.map((p) => p.join(',')).join(' ')} />
        {points.map(([cx, cy], i) => (
          <g key={i} data-testid="game-dot" className="memory__game">
            <title>{`${values[i]}% perfect`}</title>
            <circle className="memory__hit" cx={cx} cy={cy} r="12" />
            <circle className="memory__dot" cx={cx} cy={cy} r="4" />
          </g>
        ))}
      </svg>
      <p className="memory__note">Perfection, oldest game to newest · {board}</p>
    </section>
  );
}

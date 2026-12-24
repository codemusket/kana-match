// With `rows`, the board shows which row holds the match.
export function slipsText(slips, misses, rows = true) {
  if (misses === 0) return 'Not a single miss!';
  if (slips === 0) return `No avoidable misses: ${misses === 1 ? 'the 1 miss was' : `all ${misses} were`} bad luck.`;
  const why = rows ? 'used a card you had seen, forgot its match, or picked the wrong row' : 'used a card you had seen or forgot its match';
  return `${slips} of ${misses} ${misses === 1 ? 'miss' : 'misses'} ${slips === 1 ? 'was' : 'were'} avoidable: you ${why}.`;
}

// A half-circle gauge from 0 (left) to 100 (right). With pathLength 100, a dash is a percentage.
const ARC = 'M 10 50 A 40 40 0 0 1 90 50';

export default function Dial({ value, large = false }) {
  return (
    <div
      className={large ? 'dial dial--large' : 'dial'}
      role="meter"
      aria-label="Perfection"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`${value}%`}
      title="Perfection: drops on a miss you could have avoided, not on bad luck"
    >
      <svg viewBox="0 0 100 56" aria-hidden="true">
        <path className="dial__track" d={ARC} pathLength="100" />
        <path className="dial__fill" d={ARC} pathLength="100" strokeDasharray={`${value} 200`} />
        <line className="dial__needle" data-testid="needle" x1="50" y1="50" x2="50" y2="20" style={{ transform: `rotate(${value * 1.8 - 90}deg)` }} />
        <circle className="dial__hub" cx="50" cy="50" r="4" />
      </svg>
      <span className="dial__text"><b>{value}%</b> <span>perfect</span></span>
    </div>
  );
}

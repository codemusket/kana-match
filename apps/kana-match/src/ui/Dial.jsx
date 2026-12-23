export function slipsText(slips) {
  if (slips === 0) return 'No avoidable misses. Perfect memory!';
  return slips === 1
    ? '1 avoidable miss: a card you had seen gave it away.'
    : `${slips} avoidable misses: a card you had seen gave them away.`;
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
      title="Perfection: drops when a card you had already seen gave the answer away"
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

// `side` colours the back; without one, every back looks the same.
export default function Card({ card, state, side = 'kana', onFlip }) {
  const showing = state === 'up' || state === 'matched';
  const label =
    !showing ? 'face-down card'
    : state === 'matched' ? `matched ${card.kind} ${card.face} (${card.romaji})`
    : `${card.kind} ${card.face}`;
  return (
    <button
      type="button"
      data-testid={`card-${card.id}`}
      className={`card card--${state} card--${card.kind} card--${side}`}
      aria-label={label}
      disabled={state === 'matched' || state === 'blocked'}
      onClick={() => onFlip(card.id)}
    >
      <span data-testid="card" data-card-id={card.id} hidden />
      {showing ? (
        <span className="card__face">
          <span className={`card__glyph${card.kind !== 'romaji' && card.face.length > 1 ? ' card__glyph--combo' : ''}`} lang={card.kind === 'romaji' ? 'en' : 'ja'}>{card.face}</span>
          {state === 'matched' && card.kind !== 'romaji' && <span className="card__reading">{card.romaji}</span>}
        </span>
      ) : (
        <span className="card__back" aria-hidden="true" />
      )}
    </button>
  );
}

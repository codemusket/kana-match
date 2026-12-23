import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Card from './Card.jsx';

const kanaCard = { id: 'ka-hiragana', pairId: 'ka', kind: 'hiragana', face: 'か', romaji: 'ka' };
const romajiCard = { id: 'ka-romaji', pairId: 'ka', kind: 'romaji', face: 'ka', romaji: 'ka' };

describe('Card (D2/D3/D4/D7)', () => {
  it('face down hides the face and flips on click', async () => {
    const onFlip = vi.fn();
    render(<Card card={kanaCard} state="down" onFlip={onFlip} />);
    const btn = screen.getByRole('button', { name: /face-down card/i });
    expect(btn).not.toHaveTextContent('か');
    await userEvent.click(btn);
    expect(onFlip).toHaveBeenCalledWith('ka-hiragana');
  });

  it('D2d: a blocked card stays face down and cannot be pressed', () => {
    render(<Card card={kanaCard} state="blocked" side="answers" onFlip={() => {}} />);
    const btn = screen.getByRole('button', { name: /face-down card/i });
    expect(btn).toBeDisabled();
    expect(btn).not.toHaveTextContent('か');
    expect(btn).toHaveClass('card--answers');
  });

  it('face up shows the kana with its kind in the label', () => {
    render(<Card card={kanaCard} state="up" onFlip={() => {}} />);
    expect(screen.getByRole('button', { name: 'hiragana か' })).toHaveTextContent('か');
  });

  it('romaji card uses a distinct style', () => {
    render(<Card card={romajiCard} state="up" onFlip={() => {}} />);
    expect(screen.getByRole('button', { name: 'romaji ka' })).toHaveClass('card--romaji');
  });

  it('H1: a two-character kana is sized to fit its card', () => {
    render(<Card card={{ ...kanaCard, face: 'きゃ' }} state="up" onFlip={() => {}} />);
    expect(screen.getByText('きゃ')).toHaveClass('card__glyph--combo');
  });

  it('matched card shows the reading and is disabled', () => {
    render(<Card card={kanaCard} state="matched" onFlip={() => {}} />);
    const btn = screen.getByRole('button', { name: /matched hiragana か \(ka\)/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent('ka');
  });
});

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Dial, { slipsText } from './Dial.jsx';

describe('Dial (M1/M4)', () => {
  it.each([[0, -90], [50, 0], [100, 90]])('at %i%% the needle points at %i degrees', (value, angle) => {
    render(<Dial value={value} />);
    expect(screen.getByRole('meter', { name: 'Perfection' })).toHaveAttribute('aria-valuenow', String(value));
    expect(screen.getByText(`${value}%`)).toBeInTheDocument();
    expect(screen.getByTestId('needle').style.transform).toBe(`rotate(${angle}deg)`);
  });

  it('says what the misses were', () => {
    expect(slipsText(0)).toBe('No avoidable misses. Perfect memory!');
    expect(slipsText(1)).toBe('1 avoidable miss: a card you had seen gave it away.');
    expect(slipsText(3)).toBe('3 avoidable misses: a card you had seen gave them away.');
  });
});

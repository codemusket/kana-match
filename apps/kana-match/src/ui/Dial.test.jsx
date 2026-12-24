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
    expect(slipsText(0, 0)).toBe('Not a single miss!');
    expect(slipsText(0, 1)).toBe('No avoidable misses: the 1 miss was bad luck.');
    expect(slipsText(0, 5)).toBe('No avoidable misses: all 5 were bad luck.');
    expect(slipsText(1, 5)).toBe('1 of 5 misses was avoidable: you used a card you had seen, forgot its match, or picked the wrong row.');
    expect(slipsText(3, 5, false)).toBe('3 of 5 misses were avoidable: you used a card you had seen or forgot its match.');
    expect(slipsText(1, 1, false)).toBe('1 of 1 miss was avoidable: you used a card you had seen or forgot its match.');
  });
});

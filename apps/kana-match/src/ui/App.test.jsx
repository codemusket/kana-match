import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App, { seedFromSearch } from './App.jsx';

describe('App', () => {
  it('seedFromSearch reads ?seed=N', () => {
    expect(seedFromSearch('?seed=12')).toBe(12);
    expect(seedFromSearch('')).toBeNull();
    expect(seedFromSearch('?seed=abc')).toBeNull();
  });

  it('goes setup -> game -> setup, keeping config', () => {
    render(<App seed={3} />);
    fireEvent.click(screen.getByRole('checkbox', { name: /^ka row/i }));
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(screen.getAllByRole('button', { name: /face-down card/i })).toHaveLength(10);
    fireEvent.click(screen.getByRole('button', { name: /change setup/i }));
    expect(screen.getByRole('checkbox', { name: /^ka row/i })).not.toBeChecked();
  });

  it('works unseeded', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /start/i }));
    expect(screen.getAllByRole('button', { name: /face-down card/i })).toHaveLength(20);
  });
});

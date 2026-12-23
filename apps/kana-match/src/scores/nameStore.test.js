import { describe, it, expect, beforeEach } from 'vitest';
import { createNameStore } from './nameStore.js';

describe('nameStore (G2)', () => {
  beforeEach(() => window.localStorage.clear());

  it('remembers the last name', () => {
    expect(createNameStore().load()).toBe('');
    createNameStore().save('Aki');
    expect(createNameStore().load()).toBe('Aki');
  });

  it('G5: blocked storage never throws', () => {
    const store = createNameStore(() => { throw new Error('SecurityError'); });
    expect(store.load()).toBe('');
    expect(() => store.save('Aki')).not.toThrow();
  });
});

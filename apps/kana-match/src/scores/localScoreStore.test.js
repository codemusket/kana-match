import { describe, it, expect, beforeEach } from 'vitest';
import { createLocalScoreStore } from './localScoreStore.js';

const list = [{ moves: 5, seconds: 42, date: '2026-01-02T12:00:00.000Z' }];

describe('localScoreStore', () => {
  beforeEach(() => window.localStorage.clear());

  it('F5: a new store reads what an earlier one saved, per key', () => {
    createLocalScoreStore().save('one', list);
    expect(createLocalScoreStore().load('one')).toEqual(list);
    expect(createLocalScoreStore().load('two')).toEqual([]);
  });

  it('F5: namespaces its keys, because github.io pages share one origin', () => {
    createLocalScoreStore().save('one', list);
    expect(window.localStorage.key(0)).toMatch(/^kana-match:/);
  });

  it.each([
    ['broken JSON', '{oops'],
    ['not a list', '{"moves":5}'],
    ['null', 'null'],
    ['bad entries', '[null,{"moves":"5","seconds":1,"date":"2026-01-02"},{"moves":5,"date":"2026-01-02"},{"moves":5,"seconds":1,"date":"never"}]'],
  ])('F6: %s loads as no scores', (_, raw) => {
    createLocalScoreStore().save('one', list);
    window.localStorage.setItem(window.localStorage.key(0), raw);
    expect(createLocalScoreStore().load('one')).toEqual([]);
  });

  it('F6: blocked storage never throws', () => {
    const store = createLocalScoreStore(() => { throw new Error('SecurityError'); });
    expect(store.load('one')).toEqual([]);
    expect(() => store.save('one', list)).not.toThrow();
  });
});

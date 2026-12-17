import { expect, it } from 'vitest';
import { calculateLossPercent } from './statistics.js';

it('TC-017: 2 failed requests out of 5 gives 40% loss', () => {
  const attempts = [
    { ok: true, elapsedMs: 10 },
    { ok: true, elapsedMs: 20 },
    { ok: true, elapsedMs: 30 },
    { ok: false, elapsedMs: null },
    { ok: false, elapsedMs: null },
  ];

  expect(calculateLossPercent(attempts)).toBe(40);
});
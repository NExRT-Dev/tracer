import { describe, expect, it } from 'vitest';
import { rankServerResults, SERVER_STATUS } from './ranking.js';

function ok(elapsedMs, attemptIndex = 1) {
  return { attemptIndex, ok: true, elapsedMs, error: null };
}

function fail(attemptIndex = 1) {
  return { attemptIndex, ok: false, elapsedMs: null, error: 'Failed' };
}

describe('ranking module', () => {
  it('ranks reachable servers by ascending median and marks lowest as Nearest', () => {
    const input = [
      {
        server: { id: 'eu', name: 'Frankfurt', region: 'EU', url: 'https://eu.example.com' },
        attempts: [ok(50, 1), ok(120, 2), ok(130, 3), ok(140, 4), ok(150, 5)],
      },
      {
        server: { id: 'sg', name: 'Singapore', region: 'APAC', url: 'https://sg.example.com' },
        attempts: [ok(90, 1), ok(30, 2), ok(40, 3), ok(50, 4), ok(60, 5)],
      },
    ];

    const snapshot = [...input];
    const { rankedResults, nearestServerId, hasNearest } = rankServerResults(input);

    expect(input).toEqual(snapshot);
    expect(hasNearest).toBe(true);
    expect(nearestServerId).toBe('sg');
    expect(rankedResults.map((r) => [r.server.id, r.status])).toEqual([
      ['sg', SERVER_STATUS.NEAREST],
      ['eu', SERVER_STATUS.REACHABLE],
    ]);
  });

  it('breaks equal medians deterministically by server name ascending', () => {
    const input = [
      {
        server: { id: 'tyo', name: 'Tokyo', region: 'APAC', url: 'https://tyo.example.com' },
        attempts: [ok(10, 1), ok(50, 2), ok(50, 3), ok(50, 4), ok(50, 5)],
      },
      {
        server: { id: 'blr', name: 'Bangalore', region: 'APAC', url: 'https://blr.example.com' },
        attempts: [ok(10, 1), ok(50, 2), ok(50, 3), ok(50, 4), ok(50, 5)],
      },
    ];

    const { rankedResults, nearestServerId } = rankServerResults(input);
    expect(nearestServerId).toBe('blr');
    expect(rankedResults.map((r) => r.server.id)).toEqual(['blr', 'tyo']);
  });

  it('places unreachable and warm-up-only servers after reachable servers', () => {
    const input = [
      {
        server: { id: 'dead', name: 'London', region: 'EU', url: 'https://ldn.example.com' },
        attempts: [fail(1), fail(2), fail(3), fail(4), fail(5)],
      },
      {
        server: { id: 'warmup', name: 'Sydney', region: 'APAC', url: 'https://syd.example.com' },
        attempts: [ok(20, 1), fail(2), fail(3), fail(4), fail(5)],
      },
      {
        server: { id: 'sg', name: 'Singapore', region: 'APAC', url: 'https://sg.example.com' },
        attempts: [ok(20, 1), ok(80, 2), ok(90, 3), ok(100, 4), ok(110, 5)],
      },
    ];

    const { rankedResults, nearestServerId, hasNearest } = rankServerResults(input);
    expect(hasNearest).toBe(true);
    expect(nearestServerId).toBe('sg');
    expect(rankedResults.map((r) => [r.server.id, r.status])).toEqual([
      ['sg', SERVER_STATUS.NEAREST],
      ['dead', SERVER_STATUS.UNREACHABLE],
      ['warmup', SERVER_STATUS.NO_USABLE_SAMPLES],
    ]);
  });

  it('does not mark any server Nearest when all servers fail or lack usable samples', () => {
    const input = [
      {
        server: { id: 'a', name: 'Alpha', region: 'US', url: 'https://a.example.com' },
        attempts: [fail(1), fail(2), fail(3), fail(4), fail(5)],
      },
      {
        server: { id: 'b', name: 'Beta', region: 'EU', url: 'https://b.example.com' },
        attempts: [ok(15, 1), fail(2), fail(3), fail(4), fail(5)],
      },
    ];

    const { rankedResults, nearestServerId, hasNearest } = rankServerResults(input);
    expect(hasNearest).toBe(false);
    expect(nearestServerId).toBeNull();
    expect(rankedResults.every((r) => r.isNearest === false)).toBe(true);
  });

  it('handles empty input array safely', () => {
    expect(rankServerResults([])).toEqual({
      rankedResults: [],
      nearestServerId: null,
      hasNearest: false,
    });
  });
});

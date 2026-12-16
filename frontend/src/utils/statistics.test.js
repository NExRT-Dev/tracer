import { describe, expect, it } from 'vitest';
import {
  calculateJitter,
  calculateLossPercent,
  calculateMax,
  calculateMedian,
  calculateMin,
  calculateServerStatistics,
} from './statistics.js';

function ok(elapsedMs, attemptIndex = 1) {
  return { attemptIndex, ok: true, elapsedMs, error: null };
}

function fail(error = 'Timeout', attemptIndex = 1) {
  return { attemptIndex, ok: false, elapsedMs: null, error };
}

describe('statistics module', () => {
  it('computes odd median without mutating input array', () => {
    const input = [10, 30, 20];
    expect(calculateMedian(input)).toBe(20);
    expect(input).toEqual([10, 30, 20]);
  });

  it('computes even median as the average of the two middle values', () => {
    expect(calculateMedian([10, 20, 30, 40])).toBe(25);
  });

  it('computes min and max accurately', () => {
    expect(calculateMin([8, 3, 12])).toBe(3);
    expect(calculateMax([8, 3, 12])).toBe(12);
  });

  it('computes jitter using consecutive differences in original order', () => {
    // |80 - 100| = 20, |90 - 80| = 10 -> average = 15
    expect(calculateJitter([100, 80, 90])).toBe(15);
    // Worked example from guide: 80, 90, 100 -> (|90-80| + |100-90|) / 2 = 10
    expect(calculateJitter([80, 90, 100])).toBe(10);
  });

  it('returns null stats and 100% loss when all 5 attempts fail', () => {
    const attempts = [fail('e1', 1), fail('e2', 2), fail('e3', 3), fail('e4', 4), fail('e5', 5)];
    const stats = calculateServerStatistics(attempts);

    expect(stats).toEqual({
      totalAttempts: 5,
      usableCount: 0,
      warmupSucceeded: false,
      min: null,
      median: null,
      max: null,
      jitter: null,
      lossPercent: 100,
    });
  });

  it('handles a single usable sample in attempts 2-5', () => {
    const attempts = [fail('e1', 1), fail('e2', 2), ok(42, 3), fail('e4', 4), fail('e5', 5)];
    const stats = calculateServerStatistics(attempts);

    expect(stats.usableCount).toBe(1);
    expect(stats.min).toBe(42);
    expect(stats.median).toBe(42);
    expect(stats.max).toBe(42);
    expect(stats.jitter).toBeNull();
    expect(stats.lossPercent).toBe(80);
  });

  it('excludes attempt 1 warm-up from min, median, max, and jitter', () => {
    const attempts = [ok(5, 1), ok(40, 2), ok(50, 3), ok(60, 4), ok(70, 5)];
    const stats = calculateServerStatistics(attempts);

    expect(stats.warmupSucceeded).toBe(true);
    expect(stats.usableCount).toBe(4);
    expect(stats.min).toBe(40);
    expect(stats.median).toBe(55);
    expect(stats.max).toBe(70);
    expect(stats.jitter).toBe(10);
    expect(stats.lossPercent).toBe(0);
  });

  it('includes attempt 1 failure in packet loss percentage', () => {
    const attempts = [fail('timeout', 1), ok(80, 2), ok(90, 3), ok(100, 4), ok(110, 5)];
    expect(calculateLossPercent(attempts)).toBe(20);
  });

  it('handles warm-up-only success with null latency stats and 80% loss', () => {
    const attempts = [ok(25, 1), fail('e2', 2), fail('e3', 3), fail('e4', 4), fail('e5', 5)];
    const stats = calculateServerStatistics(attempts);

    expect(stats.warmupSucceeded).toBe(true);
    expect(stats.usableCount).toBe(0);
    expect(stats.min).toBeNull();
    expect(stats.median).toBeNull();
    expect(stats.max).toBeNull();
    expect(stats.jitter).toBeNull();
    expect(stats.lossPercent).toBe(80);
  });

  it('handles empty inputs safely without NaN or exceptions', () => {
    expect(calculateMin([])).toBeNull();
    expect(calculateMedian([])).toBeNull();
    expect(calculateMax([])).toBeNull();
    expect(calculateJitter([])).toBeNull();
    expect(calculateLossPercent([])).toBeNull();

    expect(calculateServerStatistics([])).toEqual({
      totalAttempts: 0,
      usableCount: 0,
      warmupSucceeded: false,
      min: null,
      median: null,
      max: null,
      jitter: null,
      lossPercent: null,
    });
  });
});

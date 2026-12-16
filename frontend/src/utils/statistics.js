function isValidLatencyNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isSuccessfulAttempt(attempt) {
  return Boolean(attempt && attempt.ok === true && isValidLatencyNumber(attempt.elapsedMs));
}

/**
 * Returns the smallest latency in ms, or null when no usable samples exist.
 */
export function calculateMin(samples) {
  if (!Array.isArray(samples) || samples.length === 0) {
    return null;
  }
  const valid = samples.filter(isValidLatencyNumber);
  if (valid.length === 0) {
    return null;
  }
  return Math.min(...valid);
}

/**
 * Returns the median latency in ms (average of two middle values for even counts),
 * or null when no usable samples exist. Does not mutate the input array.
 */
export function calculateMedian(samples) {
  if (!Array.isArray(samples) || samples.length === 0) {
    return null;
  }
  const valid = samples.filter(isValidLatencyNumber);
  if (valid.length === 0) {
    return null;
  }
  const sorted = [...valid].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Returns the largest latency in ms, or null when no usable samples exist.
 */
export function calculateMax(samples) {
  if (!Array.isArray(samples) || samples.length === 0) {
    return null;
  }
  const valid = samples.filter(isValidLatencyNumber);
  if (valid.length === 0) {
    return null;
  }
  return Math.max(...valid);
}

/**
 * Mean absolute difference between consecutive successful samples in original attempt order.
 * Returns null if fewer than 2 usable samples exist (never returns 0 or NaN for insufficient data).
 */
export function calculateJitter(samplesInOrder) {
  if (!Array.isArray(samplesInOrder) || samplesInOrder.length < 2) {
    return null;
  }
  const valid = samplesInOrder.filter(isValidLatencyNumber);
  if (valid.length < 2) {
    return null;
  }

  let diffSum = 0;
  for (let i = 1; i < valid.length; i += 1) {
    diffSum += Math.abs(valid[i] - valid[i - 1]);
  }
  return diffSum / (valid.length - 1);
}

/**
 * Calculates packet loss percentage across ALL attempts (including attempt 1 warm-up).
 * Returns null for empty input to prevent divide-by-zero / NaN.
 */
export function calculateLossPercent(attempts) {
  if (!Array.isArray(attempts) || attempts.length === 0) {
    return null;
  }
  const failedCount = attempts.filter((attempt) => !isSuccessfulAttempt(attempt)).length;
  return (failedCount / attempts.length) * 100;
}

/**
 * Computes all latency and loss statistics for a server's attempt list.
 * - Attempt 1 (index 0) is discarded from min, median, max, and jitter (DNS/TLS warm-up).
 * - All attempts (1..N) are included in lossPercent.
 * - Never mutates the input array and returns null (never 0 or NaN) when stats are unavailable.
 */
export function calculateServerStatistics(attempts) {
  if (!Array.isArray(attempts) || attempts.length === 0) {
    return {
      totalAttempts: 0,
      usableCount: 0,
      warmupSucceeded: false,
      min: null,
      median: null,
      max: null,
      jitter: null,
      lossPercent: null,
    };
  }

  const warmupSucceeded = isSuccessfulAttempt(attempts[0]);
  const usableLatencies = attempts
    .slice(1)
    .filter(isSuccessfulAttempt)
    .map((attempt) => attempt.elapsedMs);

  return {
    totalAttempts: attempts.length,
    usableCount: usableLatencies.length,
    warmupSucceeded,
    min: calculateMin(usableLatencies),
    median: calculateMedian(usableLatencies),
    max: calculateMax(usableLatencies),
    jitter: calculateJitter(usableLatencies),
    lossPercent: calculateLossPercent(attempts),
  };
}

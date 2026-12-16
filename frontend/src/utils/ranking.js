import { calculateServerStatistics } from './statistics.js';

export const SERVER_STATUS = {
  NEAREST: 'Nearest',
  REACHABLE: 'Reachable',
  NO_USABLE_SAMPLES: 'No usable samples',
  UNREACHABLE: 'Unreachable',
};

function compareServerIdentity(a, b) {
  const nameA = a?.server?.name ?? '';
  const nameB = b?.server?.name ?? '';
  const byName = nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
  if (byName !== 0) {
    return byName;
  }
  const idA = a?.server?.id ?? '';
  const idB = b?.server?.id ?? '';
  return idA.localeCompare(idB);
}

function isReachableCandidate(stats) {
  return Boolean(stats && stats.usableCount > 0 && typeof stats.median === 'number');
}

/**
 * Ranks server probe results deterministically without mutating inputs:
 * 1. Reachable candidates (usableCount > 0) sorted by ascending median,
 *    with deterministic name/id tie-breaking.
 * 2. Lowest-median candidate is marked "Nearest".
 * 3. Warm-up-only ("No usable samples") and all-failed ("Unreachable") servers rank last.
 */
export function rankServerResults(results) {
  if (!Array.isArray(results) || results.length === 0) {
    return {
      rankedResults: [],
      nearestServerId: null,
      hasNearest: false,
    };
  }

  const normalized = results.map((entry) => {
    const stats = entry.stats ?? calculateServerStatistics(entry.attempts);
    return {
      server: entry.server,
      attempts: entry.attempts ?? [],
      stats,
    };
  });

  const candidates = normalized.filter((item) => isReachableCandidate(item.stats));
  const nonCandidates = normalized.filter((item) => !isReachableCandidate(item.stats));

  candidates.sort((a, b) => {
    if (a.stats.median !== b.stats.median) {
      return a.stats.median - b.stats.median;
    }
    return compareServerIdentity(a, b);
  });

  nonCandidates.sort(compareServerIdentity);

  const combined = [...candidates, ...nonCandidates];
  const nearestServerId = candidates.length > 0 ? candidates[0].server.id : null;

  const rankedResults = combined.map((item, index) => {
    const reachable = isReachableCandidate(item.stats);
    const isNearest = reachable && index === 0;

    let status;
    if (isNearest) {
      status = SERVER_STATUS.NEAREST;
    } else if (reachable) {
      status = SERVER_STATUS.REACHABLE;
    } else if (item.stats.warmupSucceeded) {
      status = SERVER_STATUS.NO_USABLE_SAMPLES;
    } else {
      status = SERVER_STATUS.UNREACHABLE;
    }

    return {
      ...item,
      rank: index + 1,
      isNearest,
      status,
    };
  });

  return {
    rankedResults,
    nearestServerId,
    hasNearest: nearestServerId !== null,
  };
}

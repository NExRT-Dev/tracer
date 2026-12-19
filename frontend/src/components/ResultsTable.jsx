import { SERVER_STATUS } from '../utils/ranking.js';

function formatMs(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 'N/A';
  }
  return `${value.toFixed(1)} ms`;
}

function formatLoss(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 'N/A';
  }
  const rounded = Number(value.toFixed(1));
  return `${rounded}%`;
}

function getStatusBadgeClass(status) {
  switch (status) {
    case SERVER_STATUS.NEAREST:
      return 'badge badge-nearest';
    case SERVER_STATUS.REACHABLE:
      return 'badge badge-reachable';
    case SERVER_STATUS.NO_USABLE_SAMPLES:
      return 'badge badge-warning';
    case SERVER_STATUS.UNREACHABLE:
      return 'badge badge-unreachable';
    default:
      return 'badge badge-pending';
  }
}

function getFailureSummary(attempts = []) {
  const failed = attempts.filter((attempt) => !attempt.ok && attempt.error);
  if (failed.length === 0) {
    return null;
  }
  const lastError = failed[failed.length - 1].error;
  return failed.length === attempts.length
    ? `Failed: ${lastError}`
    : `${failed.length}/${attempts.length} failed (${lastError})`;
}

function AttemptDots({ attempts = [] }) {
  if (!attempts || attempts.length === 0) {
    return null;
  }

  return (
    <div className="attempt-dots" aria-label="Sample attempt breakdown">
      {attempts.map((attempt, index) => {
        const isWarmup = index === 0;
        const stateClass = attempt.ok
          ? isWarmup
            ? 'dot-warmup'
            : 'dot-ok'
          : 'dot-fail';
        const label = isWarmup ? `Attempt 1 (warm-up)` : `Attempt ${attempt.attemptIndex}`;
        const detail = attempt.ok
          ? `${attempt.elapsedMs.toFixed(1)} ms`
          : attempt.error || 'Failed';

        return (
          <span
            key={attempt.attemptIndex}
            className={`attempt-dot ${stateClass}`}
            title={`${label}: ${detail}`}
          >
            {isWarmup ? 'W' : attempt.attemptIndex}
          </span>
        );
      })}
    </div>
  );
}

export default function ResultsTable({
  servers,
  rankedResults,
  liveResultsById = {},
  attemptProgressByServer,
  phase,
  backendUnavailable = false,
  onRemoveProbedDomain,
}) {
  const showRanked = phase === 'completed' && rankedResults.length > 0;

  if (!showRanked && (!servers || servers.length === 0)) {
    return null;
  }

  const isTesting = phase === 'testing' || phase === 'loading';
  const maxMedian = showRanked
    ? Math.max(
        1,
        ...rankedResults
          .map((item) => item.stats.median)
          .filter((val) => typeof val === 'number' && Number.isFinite(val))
      )
    : 1;

  return (
    <section className="table-card" aria-label="Latency test results">
      <div className="table-card-header">
        <h2 className="card-heading">Server Results</h2>
        <div className="legend-row" aria-hidden="true">
          <span className="legend-item">
            <span className="attempt-dot dot-warmup">W</span> Warm-up (excluded)
          </span>
          <span className="legend-item">
            <span className="attempt-dot dot-ok">2</span> Usable sample
          </span>
          <span className="legend-item">
            <span className="attempt-dot dot-fail">2</span> Failed
          </span>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="results-table">
          <thead>
            <tr>
              <th scope="col" className="col-rank">#</th>
              <th scope="col" className="col-server">Server</th>
              <th scope="col">Region</th>
              <th scope="col">Min</th>
              <th scope="col">Median</th>
              <th scope="col">Max</th>
              <th scope="col">Jitter</th>
              <th scope="col">Loss</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {showRanked
              ? rankedResults.map((item) => {
                  const hasMedian =
                    typeof item.stats.median === 'number' &&
                    Number.isFinite(item.stats.median);
                  const barPercent = hasMedian
                    ? Math.max(8, Math.min(100, Math.round((item.stats.median / maxMedian) * 100)))
                    : 0;
                  const failureSummary = getFailureSummary(item.attempts);

                  return (
                    <tr
                      key={item.server.id}
                      className={item.isNearest ? 'row-nearest' : undefined}
                    >
                      <td className="col-rank">
                        <span
                          className={`rank-pill ${
                            item.isNearest ? 'rank-pill-nearest' : ''
                          }`}
                        >
                          {item.rank}
                        </span>
                      </td>
                      <td className="col-server">
                        <div className="server-name">
                          {item.server.name}
                          {item.server.isBackendDomainProbe && (
                            <span className="custom-tag">Backend Probe</span>
                          )}
                        </div>
                        <div className="server-url">{item.server.url}</div>
                        <AttemptDots attempts={item.attempts} />
                        {failureSummary && (
                          <div className="failure-reason">{failureSummary}</div>
                        )}
                      </td>
                      <td>
                        <span className="region-pill">{item.server.region}</span>
                      </td>
                      <td className="num-cell">{formatMs(item.stats.min)}</td>
                      <td className="num-cell cell-median">
                        <div>{formatMs(item.stats.median)}</div>
                        {hasMedian && (
                          <div className="latency-bar-track" aria-hidden="true">
                            <div
                              className={`latency-bar-fill ${
                                item.isNearest ? 'latency-bar-nearest' : ''
                              }`}
                              style={{ width: `${barPercent}%` }}
                            />
                          </div>
                        )}
                      </td>
                      <td className="num-cell">{formatMs(item.stats.max)}</td>
                      <td className="num-cell">{formatMs(item.stats.jitter)}</td>
                      <td className="num-cell">{formatLoss(item.stats.lossPercent)}</td>
                      <td>
                        <div className="status-cell">
                          <span className={getStatusBadgeClass(item.status)}>
                            {item.status}
                          </span>
                          {item.server.isBackendDomainProbe && (
                            <button
                              type="button"
                              className="btn-link-remove"
                              onClick={() => onRemoveProbedDomain?.(item.server.id)}
                              disabled={isTesting}
                              aria-label={`Remove ${item.server.name}`}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              : servers.map((server, idx) => {
                  const live = liveResultsById[server.id];
                  const doneCount = attemptProgressByServer[server.id] ?? 0;
                  const failureSummary = live ? getFailureSummary(live.attempts) : null;

                  let statusText = backendUnavailable ? 'Backend offline' : 'Ready';
                  let badgeClass = backendUnavailable
                    ? 'badge badge-warning'
                    : 'badge badge-pending';

                  if (live) {
                    if (live.stats.usableCount > 0) {
                      statusText = 'Measured';
                      badgeClass = 'badge badge-reachable';
                    } else if (live.stats.warmupSucceeded) {
                      statusText = SERVER_STATUS.NO_USABLE_SAMPLES;
                      badgeClass = 'badge badge-warning';
                    } else {
                      statusText = SERVER_STATUS.UNREACHABLE;
                      badgeClass = 'badge badge-unreachable';
                    }
                  } else if (phase === 'testing') {
                    statusText = `Probing (${doneCount}/5)`;
                    badgeClass = 'badge badge-pending';
                  }

                  return (
                    <tr key={server.id}>
                      <td className="col-rank">
                        <span className="rank-pill">{idx + 1}</span>
                      </td>
                      <td className="col-server">
                        <div className="server-name">
                          {server.name}
                          {server.isBackendDomainProbe && (
                            <span className="custom-tag">Backend Probe</span>
                          )}
                        </div>
                        <div className="server-url">{server.url}</div>
                        {live && <AttemptDots attempts={live.attempts} />}
                        {failureSummary && (
                          <div className="failure-reason">{failureSummary}</div>
                        )}
                      </td>
                      <td>
                        <span className="region-pill">{server.region}</span>
                      </td>
                      <td className="num-cell">
                        {live ? formatMs(live.stats.min) : phase === 'testing' ? '...' : 'N/A'}
                      </td>
                      <td className="num-cell cell-median">
                        {live ? formatMs(live.stats.median) : phase === 'testing' ? '...' : 'N/A'}
                      </td>
                      <td className="num-cell">
                        {live ? formatMs(live.stats.max) : phase === 'testing' ? '...' : 'N/A'}
                      </td>
                      <td className="num-cell">
                        {live ? formatMs(live.stats.jitter) : phase === 'testing' ? '...' : 'N/A'}
                      </td>
                      <td className="num-cell">
                        {live ? formatLoss(live.stats.lossPercent) : phase === 'testing' ? '...' : 'N/A'}
                      </td>
                      <td>
                        <div className="status-cell">
                          <span className={badgeClass}>{statusText}</span>
                          {server.isBackendDomainProbe && (
                            <button
                              type="button"
                              className="btn-link-remove"
                              onClick={() => onRemoveProbedDomain?.(server.id)}
                              disabled={isTesting}
                              aria-label={`Remove ${server.name}`}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

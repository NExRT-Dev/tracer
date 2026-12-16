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

export default function ResultsTable({
  servers,
  rankedResults,
  liveResultsById = {},
  attemptProgressByServer,
  phase,
  onRemoveCustomServer,
}) {
  const showRanked = phase === 'completed' && rankedResults.length > 0;

  if (!showRanked && (!servers || servers.length === 0)) {
    return null;
  }

  const isTesting = phase === 'testing' || phase === 'loading';

  return (
    <div className="table-wrapper">
      <table className="results-table">
        <thead>
          <tr>
            <th scope="col">Server</th>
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
            ? rankedResults.map((item) => (
                <tr
                  key={item.server.id}
                  className={item.isNearest ? 'row-nearest' : undefined}
                >
                  <td>
                    <div className="server-name">
                      {item.server.name}
                      {item.server.isCustom && (
                        <span className="custom-tag">
                          {item.server.probeMode === 'reachability'
                            ? 'Public URL'
                            : 'Custom'}
                        </span>
                      )}
                    </div>
                    <div className="server-url">{item.server.url}</div>
                  </td>
                  <td>{item.server.region}</td>
                  <td>{formatMs(item.stats.min)}</td>
                  <td className="cell-median">{formatMs(item.stats.median)}</td>
                  <td>{formatMs(item.stats.max)}</td>
                  <td>{formatMs(item.stats.jitter)}</td>
                  <td>{formatLoss(item.stats.lossPercent)}</td>
                  <td>
                    <div className="status-cell">
                      <span className={getStatusBadgeClass(item.status)}>
                        {item.status}
                      </span>
                      {item.server.isCustom && (
                        <button
                          type="button"
                          className="btn-link-remove"
                          onClick={() => onRemoveCustomServer?.(item.server.id)}
                          disabled={isTesting}
                          aria-label={`Remove ${item.server.name}`}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            : servers.map((server) => {
                const live = liveResultsById[server.id];
                const doneCount = attemptProgressByServer[server.id] ?? 0;

                let statusText = 'Ready';
                if (live) {
                  statusText =
                    live.stats.usableCount > 0
                      ? 'Measured'
                      : live.stats.warmupSucceeded
                        ? SERVER_STATUS.NO_USABLE_SAMPLES
                        : SERVER_STATUS.UNREACHABLE;
                } else if (phase === 'testing') {
                  statusText = `Probing (${doneCount}/5)`;
                }

                return (
                  <tr key={server.id}>
                    <td>
                      <div className="server-name">
                        {server.name}
                        {server.isCustom && (
                          <span className="custom-tag">
                            {server.probeMode === 'reachability'
                              ? 'Public URL'
                              : 'Custom'}
                          </span>
                        )}
                      </div>
                      <div className="server-url">{server.url}</div>
                    </td>
                    <td>{server.region}</td>
                    <td>{live ? formatMs(live.stats.min) : '...'}</td>
                    <td className="cell-median">
                      {live ? formatMs(live.stats.median) : '...'}
                    </td>
                    <td>{live ? formatMs(live.stats.max) : '...'}</td>
                    <td>{live ? formatMs(live.stats.jitter) : '...'}</td>
                    <td>{live ? formatLoss(live.stats.lossPercent) : '...'}</td>
                    <td>
                      <div className="status-cell">
                        <span className="badge badge-pending">{statusText}</span>
                        {server.isCustom && (
                          <button
                            type="button"
                            className="btn-link-remove"
                            onClick={() => onRemoveCustomServer?.(server.id)}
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
  );
}

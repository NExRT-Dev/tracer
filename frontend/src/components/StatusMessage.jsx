export default function StatusMessage({
  phase,
  serverCount,
  completedAttempts,
  totalAttempts,
  nearestResult,
  errorMessage,
  backendError,
  skippedEntries = [],
}) {
  let variant = 'info';
  let title = 'Ready';
  let detail = '';

  if (phase === 'loading') {
    variant = 'info';
    title = 'Fetching configured servers...';
    detail = 'Requesting the latest server list from GET /api/servers.';
  } else if (phase === 'error') {
    variant = 'error';
    title = 'Could not load server list';
    detail = errorMessage || 'An unexpected API error occurred.';
  } else if (phase === 'empty') {
    variant = 'warning';
    title = 'No servers configured';
    detail =
      'GET /api/servers returned an empty list. Add entries to backend/servers.json or add a server below.';
  } else if (phase === 'ready') {
    variant = 'info';
    title = `Loaded ${serverCount} ${serverCount === 1 ? 'server' : 'servers'}`;
    detail =
      'Click "Run test" to send 5 sequential HTTP probes per server in parallel.';
  } else if (phase === 'testing') {
    variant = 'info';
    title = `Probing ${serverCount} ${serverCount === 1 ? 'server' : 'servers'} in parallel...`;
    detail = `${completedAttempts} of ${totalAttempts} attempts settled (3,000 ms timeout per request).`;
  } else if (phase === 'completed') {
    if (nearestResult) {
      variant = 'success';
      title = `Nearest server: ${nearestResult.server.name} (${nearestResult.server.region})`;
      detail = `Median latency ${nearestResult.stats.median.toFixed(1)} ms across usable samples (attempts 2–5).`;
    } else {
      variant = 'warning';
      title = 'No nearest server could be determined';
      detail =
        'All servers failed or produced no usable samples in attempts 2–5.';
    }
  }

  return (
    <section
      className={`status-banner status-${variant}`}
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <span className="status-dot" aria-hidden="true" />
      <div className="status-body">
        <p className="status-title">{title}</p>
        {detail && <p className="status-detail">{detail}</p>}
        {backendError && phase !== 'error' && (
          <p className="status-subnote">
            Backend server list unavailable ({backendError}) — running with
            custom servers only.
          </p>
        )}
        {skippedEntries.length > 0 && phase !== 'error' && (
          <p className="status-subnote">
            Skipped {skippedEntries.length} invalid{' '}
            {skippedEntries.length === 1 ? 'entry' : 'entries'} from{' '}
            <code>GET /api/servers</code> ({skippedEntries[0].reason}).
          </p>
        )}
      </div>
    </section>
  );
}

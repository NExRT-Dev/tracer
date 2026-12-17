export default function StatusMessage({
  phase,
  serverCount,
  completedAttempts,
  totalAttempts,
  nearestResult,
  errorMessage,
  skippedEntries = [],
  errorAttemptId = 0,
  errorWasRunAttempt = false,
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
    title = errorWasRunAttempt
      ? 'Backend is not connected — cannot run test'
      : 'Backend is not connected';
    detail =
      errorMessage ||
      'Unable to reach the Django backend API. Start Django and try again.';
  } else if (phase === 'empty') {
    variant = 'warning';
    title = 'No servers configured';
    detail =
      'GET /api/servers returned an empty list. Add entries to backend/servers.json or add a public domain below, then click "Run test".';
  } else if (phase === 'ready') {
    variant = 'info';
    title = `Ready with ${serverCount} ${serverCount === 1 ? 'server' : 'servers'}`;
    detail =
      'Add any public domains below if desired, then click "Run test" to start probing.';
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
      key={variant === 'error' ? `err-${errorAttemptId}` : variant}
      className={`status-banner status-${variant} ${
        variant === 'error' && errorAttemptId > 1 ? 'status-error-shake' : ''
      }`}
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <span className="status-dot" aria-hidden="true" />
      <div className="status-body">
        <p className="status-title">{title}</p>
        {detail && <p className="status-detail">{detail}</p>}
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

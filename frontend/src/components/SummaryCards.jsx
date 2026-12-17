export default function SummaryCards({
  servers,
  rankedResults,
  completedAttempts,
  totalAttempts,
  phase,
}) {
  if (!servers || servers.length === 0) {
    return null;
  }

  const isCompleted = phase === 'completed' && rankedResults.length > 0;
  const nearest = isCompleted
    ? rankedResults.find((item) => item.isNearest) ?? null
    : null;
  const reachableCount = isCompleted
    ? rankedResults.filter((item) => item.stats.usableCount > 0).length
    : null;

  const nearestValue = isCompleted
    ? nearest
      ? nearest.server.name
      : 'None'
    : phase === 'testing'
      ? 'Probing...'
      : 'Pending';

  const nearestSub = isCompleted
    ? nearest
      ? `${nearest.stats.median.toFixed(1)} ms median (${nearest.server.region})`
      : 'No usable samples'
    : 'Lowest median wins';

  const jitterValue = isCompleted
    ? nearest && typeof nearest.stats.jitter === 'number'
      ? `${nearest.stats.jitter.toFixed(1)} ms`
      : 'N/A'
    : '—';

  const jitterSub = isCompleted
    ? nearest
      ? `${nearest.stats.lossPercent ?? 0}% packet loss`
      : 'No route available'
    : 'Nearest server stability';

  const reachableValue = isCompleted
    ? `${reachableCount} / ${rankedResults.length}`
    : `${servers.length} queued`;

  const reachableSub =
    totalAttempts > 0
      ? `${completedAttempts} / ${totalAttempts} probes settled`
      : `${servers.length * 5} probes ready`;

  return (
    <section className="summary-grid" aria-label="Telemetry summary metrics">
      <article className={`summary-card ${nearest ? 'summary-card-highlight' : ''}`}>
        <span className="summary-label">Best Server</span>
        <strong className="summary-value">{nearestValue}</strong>
        <span className="summary-sub">{nearestSub}</span>
      </article>

      <article className="summary-card">
        <span className="summary-label">Best Jitter</span>
        <strong className="summary-value">{jitterValue}</strong>
        <span className="summary-sub">{jitterSub}</span>
      </article>

      <article className="summary-card">
        <span className="summary-label">Reachable</span>
        <strong className="summary-value">{reachableValue}</strong>
        <span className="summary-sub">{reachableSub}</span>
      </article>
    </section>
  );
}

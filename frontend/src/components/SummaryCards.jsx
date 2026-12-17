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
      ? 'Measuring...'
      : 'Pending';

  const nearestSub = isCompleted
    ? nearest
      ? `${nearest.stats.median.toFixed(1)} ms median (${nearest.server.region})`
      : 'No usable samples'
    : 'Lowest median wins';

  const reachableValue = isCompleted
    ? `${reachableCount} / ${rankedResults.length}`
    : `${servers.length} configured`;

  const reachableSub = isCompleted
    ? reachableCount === rankedResults.length
      ? 'All servers responded'
      : `${rankedResults.length - reachableCount} without usable samples`
    : '5 sequential probes each';

  const probesValue =
    totalAttempts > 0 ? `${completedAttempts} / ${totalAttempts}` : `0 / ${servers.length * 5}`;

  const probesSub =
    totalAttempts > 0
      ? `${Math.min(100, Math.round((completedAttempts / totalAttempts) * 100))}% settled`
      : 'Waiting to start';

  return (
    <section className="summary-grid" aria-label="Summary metrics">
      <article className={`summary-card ${nearest ? 'summary-card-highlight' : ''}`}>
        <span className="summary-label">Nearest Server</span>
        <strong className="summary-value">{nearestValue}</strong>
        <span className="summary-sub">{nearestSub}</span>
      </article>

      <article className="summary-card">
        <span className="summary-label">Reachable Servers</span>
        <strong className="summary-value">{reachableValue}</strong>
        <span className="summary-sub">{reachableSub}</span>
      </article>

      <article className="summary-card">
        <span className="summary-label">Probe Attempts</span>
        <strong className="summary-value">{probesValue}</strong>
        <span className="summary-sub">{probesSub}</span>
      </article>
    </section>
  );
}

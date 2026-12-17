export default function ProgressIndicator({ completed, total, isActive }) {
  if (!total || total <= 0) {
    return null;
  }

  const clampedCompleted = Math.min(completed, total);
  const percent = Math.min(100, Math.round((clampedCompleted / total) * 100));

  return (
    <section className="progress-section" aria-label="Test progress">
      <div className="progress-header">
        <span className="progress-label">
          {isActive ? 'Live Probe Progress' : 'Probe Run Complete'}
        </span>
        <span className="progress-numbers">
          {clampedCompleted} / {total} attempts ({percent}%)
        </span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={clampedCompleted}
        aria-label={`Completed ${clampedCompleted} of ${total} probe attempts`}
      >
        <div
          className={`progress-fill ${isActive ? 'progress-fill-active' : ''}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </section>
  );
}

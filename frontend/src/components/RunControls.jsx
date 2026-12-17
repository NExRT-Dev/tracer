export default function RunControls({
  phase,
  hasRunOnce,
  hasServers,
  hasBackendError,
  onRunTest,
  onRetryFetch,
}) {
  const isBusy = phase === 'loading' || phase === 'testing';
  const buttonLabel =
    phase === 'testing'
      ? 'Testing...'
      : hasRunOnce
        ? 'Re-run test'
        : 'Run test';

  return (
    <div className="run-controls">
      {(phase === 'error' || hasBackendError) && (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onRetryFetch}
          disabled={isBusy}
        >
          Retry backend
        </button>
      )}

      <button
        type="button"
        className="btn btn-primary"
        onClick={onRunTest}
        disabled={isBusy || (!hasServers && phase !== 'empty')}
        aria-busy={isBusy}
      >
        <span className={`btn-icon ${phase === 'testing' ? 'spin' : ''}`} aria-hidden="true">
          {phase === 'testing' ? '↻' : '▶'}
        </span>
        <span>{buttonLabel}</span>
      </button>
    </div>
  );
}

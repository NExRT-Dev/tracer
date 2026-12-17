export default function LatencyGauge({
  phase,
  nearestResult,
  completedAttempts,
  totalAttempts,
}) {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  // 260-degree Speedtest-style arc
  const arcSpan = circumference * (260 / 360);

  let ratio = 0;
  let primaryValue = '—';
  let unit = 'ms';
  let kicker = 'READY';
  let caption = 'Click Run test to begin';
  let tone = 'idle';

  if (phase === 'error') {
    ratio = 0;
    primaryValue = 'OFF';
    unit = '';
    kicker = 'BACKEND OFFLINE';
    caption = 'Start Django on :8000';
    tone = 'error';
  } else if (phase === 'loading') {
    ratio = 0.25;
    primaryValue = '...';
    unit = '';
    kicker = 'SYNCING';
    caption = 'Loading servers';
    tone = 'active';
  } else if (phase === 'testing') {
    ratio = totalAttempts > 0 ? Math.min(1, completedAttempts / totalAttempts) : 0;
    primaryValue = `${Math.round(ratio * 100)}%`;
    unit = '';
    kicker = 'PROBING';
    caption = `${completedAttempts} / ${totalAttempts} probes`;
    tone = 'active';
  } else if (phase === 'completed') {
    if (nearestResult && typeof nearestResult.stats?.median === 'number') {
      const median = nearestResult.stats.median;
      // Map 0..300 ms onto arc visually (faster = fuller or sweet-spot fill; keep 15%..96% range)
      ratio = Math.max(0.18, Math.min(0.96, 1 - median / 400));
      primaryValue = median.toFixed(1);
      unit = 'ms';
      kicker = 'NEAREST MEDIAN';
      caption = `${nearestResult.server.name} (${nearestResult.server.region})`;
      tone = 'success';
    } else {
      ratio = 0;
      primaryValue = 'N/A';
      unit = '';
      kicker = 'NO ROUTE';
      caption = 'All servers unreachable';
      tone = 'warning';
    }
  } else if (phase === 'empty') {
    ratio = 0;
    primaryValue = '0';
    unit = 'servers';
    kicker = 'EMPTY';
    caption = 'Add a domain below';
    tone = 'warning';
  }

  const filledLength = arcSpan * ratio;
  const strokeOffset = arcSpan - filledLength;

  return (
    <div className={`gauge-wrap gauge-${tone}`} aria-label={`Latency gauge: ${kicker}`}>
      <svg className="gauge-svg" viewBox="0 0 180 165" role="img" aria-hidden="true">
        <g transform="translate(90, 92) rotate(140)">
          <circle
            className="gauge-track"
            r={radius}
            cx="0"
            cy="0"
            fill="none"
            strokeWidth="12"
            strokeDasharray={`${arcSpan} ${circumference}`}
            strokeLinecap="round"
          />
          <circle
            className="gauge-arc"
            r={radius}
            cx="0"
            cy="0"
            fill="none"
            strokeWidth="12"
            strokeDasharray={`${arcSpan} ${circumference}`}
            strokeDashoffset={strokeOffset}
            strokeLinecap="round"
          />
        </g>
      </svg>

      <div className="gauge-center">
        <span className="gauge-kicker">{kicker}</span>
        <div className="gauge-reading">
          <span className="gauge-number">{primaryValue}</span>
          {unit && <span className="gauge-unit">{unit}</span>}
        </div>
        <span className="gauge-caption" title={caption}>
          {caption}
        </span>
      </div>
    </div>
  );
}

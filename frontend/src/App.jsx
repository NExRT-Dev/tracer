import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CustomServerForm from './components/CustomServerForm.jsx';
import LatencyGauge from './components/LatencyGauge.jsx';
import ProgressIndicator from './components/ProgressIndicator.jsx';
import ResultsTable from './components/ResultsTable.jsx';
import RunControls from './components/RunControls.jsx';
import StatusMessage from './components/StatusMessage.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import {
  ATTEMPTS_PER_SERVER,
  REQUEST_TIMEOUT_MS,
  probeServer,
} from './services/latencyService.js';
import { fetchServers } from './services/serverService.js';
import { rankServerResults } from './utils/ranking.js';
import { calculateServerStatistics } from './utils/statistics.js';

function mergeServerLists(backendServers = [], domainServers = []) {
  const seenUrls = new Set(backendServers.map((s) => s.url.toLowerCase()));
  const uniqueDomains = domainServers.filter(
    (s) => !seenUrls.has(s.url.toLowerCase())
  );
  return [...backendServers, ...uniqueDomains];
}

function getInitialTheme() {
  try {
    const saved = window.localStorage.getItem('latency-checker-theme');
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [phase, setPhase] = useState('loading');
  const [backendServers, setBackendServers] = useState([]);
  const [domainServers, setDomainServers] = useState([]);
  const [rawResultsById, setRawResultsById] = useState({});
  const [liveResultsById, setLiveResultsById] = useState({});
  const [backendError, setBackendError] = useState('');
  const [skippedEntries, setSkippedEntries] = useState([]);
  const [completedAttempts, setCompletedAttempts] = useState(0);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [attemptProgressByServer, setAttemptProgressByServer] = useState({});
  const [hasRunOnce, setHasRunOnce] = useState(false);
  const [errorAttemptId, setErrorAttemptId] = useState(0);
  const [errorWasRunAttempt, setErrorWasRunAttempt] = useState(false);

  const runIdRef = useRef(0);
  const activeAbortRef = useRef(null);
  const domainServersRef = useRef(domainServers);
  domainServersRef.current = domainServers;

  const servers = useMemo(
    () => mergeServerLists(backendServers, domainServers),
    [backendServers, domainServers]
  );

  const rankedResults = useMemo(() => {
    if (phase !== 'completed') {
      return [];
    }
    const entries = servers
      .map((server) => rawResultsById[server.id])
      .filter(Boolean);
    return rankServerResults(entries).rankedResults;
  }, [phase, servers, rawResultsById]);

  const cancelActiveRun = useCallback(() => {
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
    }
  }, []);

  const resetTestProgress = useCallback(() => {
    setRawResultsById({});
    setLiveResultsById({});
    setCompletedAttempts(0);
    setTotalAttempts(0);
    setAttemptProgressByServer({});
  }, []);

  const runProbesForServers = useCallback(
    async (targetServers, currentRunId, controller) => {
      const total = targetServers.length * ATTEMPTS_PER_SERVER;
      setHasRunOnce(true);
      setTotalAttempts(total);
      setPhase('testing');

      const settled = await Promise.allSettled(
        targetServers.map(async (server) => {
          const result = await probeServer(server, {
            attempts: ATTEMPTS_PER_SERVER,
            timeoutMs: REQUEST_TIMEOUT_MS,
            signal: controller.signal,
            onAttemptComplete: ({ server: probedServer }) => {
              if (runIdRef.current !== currentRunId) {
                return;
              }
              setCompletedAttempts((prev) => Math.min(total, prev + 1));
              setAttemptProgressByServer((prev) => ({
                ...prev,
                [probedServer.id]: (prev[probedServer.id] ?? 0) + 1,
              }));
            },
          });

          if (runIdRef.current === currentRunId && !controller.signal.aborted) {
            const stats = calculateServerStatistics(result.attempts);
            setLiveResultsById((prev) => ({
              ...prev,
              [server.id]: { ...result, stats },
            }));
          }

          return result;
        })
      );

      if (runIdRef.current !== currentRunId || controller.signal.aborted) {
        return;
      }

      const nextRawById = {};
      settled.forEach((outcome, index) => {
        const fallbackServer = targetServers[index];
        const value =
          outcome.status === 'fulfilled'
            ? outcome.value
            : {
                server: fallbackServer,
                attempts: Array.from({ length: ATTEMPTS_PER_SERVER }, (_, i) => ({
                  attemptIndex: i + 1,
                  ok: false,
                  elapsedMs: null,
                  error: 'Probe execution error',
                })),
              };
        nextRawById[value.server.id] = value;
      });

      setRawResultsById(nextRawById);
      setPhase('completed');
    },
    []
  );

  const executeFetchAndMaybeProbe = useCallback(
    async ({ autoStart }) => {
      cancelActiveRun();
      const currentRunId = ++runIdRef.current;
      const controller = new AbortController();
      activeAbortRef.current = controller;

      setPhase('loading');
      setBackendError('');
      setSkippedEntries([]);
      resetTestProgress();

      let latestBackend = [];
      let skipped = [];

      try {
        latestBackend = await fetchServers({
          signal: controller.signal,
          onSkippedEntries: (entries) => {
            skipped = entries;
          },
        });
      } catch (error) {
        if (error?.name === 'AbortError' || runIdRef.current !== currentRunId) {
          return;
        }
        setBackendServers([]);
        setBackendError(error?.message || 'Failed to load server list.');
        setErrorWasRunAttempt(autoStart);
        setErrorAttemptId((prev) => prev + 1);
        setPhase('error');
        return;
      }

      if (runIdRef.current !== currentRunId) {
        return;
      }

      setBackendServers(latestBackend);
      setSkippedEntries(skipped);

      const latestServers = mergeServerLists(
        latestBackend,
        domainServersRef.current
      );

      if (latestServers.length === 0) {
        setPhase('empty');
        return;
      }

      if (!autoStart) {
        setPhase('ready');
        return;
      }

      await runProbesForServers(latestServers, currentRunId, controller);
    },
    [cancelActiveRun, resetTestProgress, runProbesForServers]
  );

  const handleLoadServers = useCallback(() => {
    executeFetchAndMaybeProbe({ autoStart: false });
  }, [executeFetchAndMaybeProbe]);

  const handleRunTest = useCallback(() => {
    executeFetchAndMaybeProbe({ autoStart: true });
  }, [executeFetchAndMaybeProbe]);

  const handleAddDomain = useCallback(
    (newDomainServer) => {
      setDomainServers((prev) => [...prev, newDomainServer]);
      resetTestProgress();
      setPhase((prevPhase) => {
        if (prevPhase === 'loading' || prevPhase === 'testing' || prevPhase === 'error') {
          return prevPhase;
        }
        return 'ready';
      });
    },
    [resetTestProgress]
  );

  const handleRemoveProbedDomain = useCallback(
    (serverId) => {
      const nextDomains = domainServersRef.current.filter(
        (item) => item.id !== serverId
      );
      setDomainServers(nextDomains);
      resetTestProgress();

      const remaining = mergeServerLists(backendServers, nextDomains);
      if (backendError) {
        setPhase('error');
      } else if (remaining.length === 0) {
        setPhase('empty');
      } else {
        setPhase('ready');
      }
    },
    [backendServers, backendError, resetTestProgress]
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('latency-checker-theme', theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  useEffect(() => {
    executeFetchAndMaybeProbe({ autoStart: false });
    return () => {
      runIdRef.current += 1;
      cancelActiveRun();
    };
  }, [executeFetchAndMaybeProbe, cancelActiveRun]);

  const nearestResult = rankedResults.find((item) => item.isNearest) ?? null;
  const isBusy = phase === 'loading' || phase === 'testing';
  const backendUnavailable = phase === 'error' || Boolean(backendError);

  return (
    <div className="page-backdrop">
      <main className="app-container">
        <header className="app-header">
          <div className="brand-block">
            <div className="brand-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 20h.01" strokeLinecap="round" />
                <path d="M8.5 16.4a5 5 0 0 1 7 0" strokeLinecap="round" />
                <path d="M5 12.85a10 10 0 0 1 14 0" strokeLinecap="round" />
                <path d="M2 8.82a15 15 0 0 1 20 0" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <h1>Server Latency Checker</h1>
              <p className="app-subtitle">
                Measures server latency via backend-configured{' '}
                <code>/ping</code> endpoints and server-side{' '}
                <code>/api/probe/</code> domain checks.
              </p>
              <div className="spec-pills">
                <span className="spec-pill">5 probes / server</span>
                <span className="spec-pill">Attempt 1 warm-up discarded</span>
                <span className="spec-pill">3,000 ms timeout</span>
                <span className="spec-pill">Ranked by median</span>
              </div>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-theme-toggle"
              onClick={() =>
                setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
              }
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              aria-pressed={theme === 'light'}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            <RunControls
              phase={phase}
              hasRunOnce={hasRunOnce}
              hasServers={servers.length > 0}
              hasBackendError={backendUnavailable}
              onRunTest={handleRunTest}
              onRetryFetch={handleLoadServers}
            />
          </div>
        </header>

        <StatusMessage
          phase={phase}
          serverCount={servers.length}
          completedAttempts={completedAttempts}
          totalAttempts={totalAttempts}
          nearestResult={nearestResult}
          errorMessage={backendError}
          skippedEntries={skippedEntries}
          errorAttemptId={errorAttemptId}
          errorWasRunAttempt={errorWasRunAttempt}
        />

        <section className="telemetry-hero" aria-label="Latency telemetry overview">
          <LatencyGauge
            phase={phase}
            nearestResult={nearestResult}
            completedAttempts={completedAttempts}
            totalAttempts={totalAttempts}
          />

          <div className="telemetry-side">
            <SummaryCards
              servers={servers}
              rankedResults={rankedResults}
              completedAttempts={completedAttempts}
              totalAttempts={totalAttempts}
              phase={phase}
            />

            {(phase === 'testing' || (phase === 'completed' && totalAttempts > 0)) && (
              <ProgressIndicator
                completed={completedAttempts}
                total={totalAttempts}
                isActive={phase === 'testing'}
              />
            )}
          </div>
        </section>

        <CustomServerForm
          existingServers={servers}
          disabled={isBusy}
          onAddDomain={handleAddDomain}
        />

        <ResultsTable
          servers={servers}
          rankedResults={rankedResults}
          liveResultsById={liveResultsById}
          attemptProgressByServer={attemptProgressByServer}
          phase={phase}
          backendUnavailable={backendUnavailable}
          onRemoveProbedDomain={handleRemoveProbedDomain}
        />
      </main>
    </div>
  );
}

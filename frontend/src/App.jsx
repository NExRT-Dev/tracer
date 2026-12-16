import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CustomServerForm from './components/CustomServerForm.jsx';
import ProgressIndicator from './components/ProgressIndicator.jsx';
import ResultsTable from './components/ResultsTable.jsx';
import RunControls from './components/RunControls.jsx';
import StatusMessage from './components/StatusMessage.jsx';
import {
  ATTEMPTS_PER_SERVER,
  REQUEST_TIMEOUT_MS,
  probeServer,
} from './services/latencyService.js';
import { fetchServers } from './services/serverService.js';
import { mergeServerLists } from './utils/customServer.js';
import { rankServerResults } from './utils/ranking.js';
import { calculateServerStatistics } from './utils/statistics.js';

export default function App() {
  const [phase, setPhase] = useState('loading');
  const [backendServers, setBackendServers] = useState([]);
  const [customServers, setCustomServers] = useState([]);
  const [rankedResults, setRankedResults] = useState([]);
  const [liveResultsById, setLiveResultsById] = useState({});
  const [backendError, setBackendError] = useState('');
  const [completedAttempts, setCompletedAttempts] = useState(0);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [attemptProgressByServer, setAttemptProgressByServer] = useState({});
  const [hasRunOnce, setHasRunOnce] = useState(false);

  const runIdRef = useRef(0);
  const activeAbortRef = useRef(null);
  const customServersRef = useRef(customServers);
  customServersRef.current = customServers;

  const servers = useMemo(
    () => mergeServerLists(backendServers, customServers),
    [backendServers, customServers]
  );

  const cancelActiveRun = useCallback(() => {
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
    }
  }, []);

  const resetTestProgress = useCallback(() => {
    setRankedResults([]);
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

      const rawResults = settled.map((outcome, index) => {
        if (outcome.status === 'fulfilled') {
          return outcome.value;
        }
        return {
          server: targetServers[index],
          attempts: Array.from({ length: ATTEMPTS_PER_SERVER }, (_, i) => ({
            attemptIndex: i + 1,
            ok: false,
            elapsedMs: null,
            error: 'Probe execution error',
          })),
        };
      });

      const { rankedResults: ranked } = rankServerResults(rawResults);
      setRankedResults(ranked);
      setPhase('completed');
    },
    []
  );

  const executeFetchAndProbe = useCallback(
    async ({ autoStart }) => {
      cancelActiveRun();
      const currentRunId = ++runIdRef.current;
      const controller = new AbortController();
      activeAbortRef.current = controller;

      setPhase('loading');
      setBackendError('');
      resetTestProgress();

      let latestBackend = [];
      let fetchErrorMessage = '';

      try {
        latestBackend = await fetchServers({ signal: controller.signal });
      } catch (error) {
        if (error?.name === 'AbortError' || runIdRef.current !== currentRunId) {
          return;
        }
        fetchErrorMessage = error?.message || 'Failed to load server list.';
      }

      if (runIdRef.current !== currentRunId) {
        return;
      }

      setBackendServers(latestBackend);
      setBackendError(fetchErrorMessage);

      const latestServers = mergeServerLists(
        latestBackend,
        customServersRef.current
      );

      if (latestServers.length === 0) {
        setPhase(fetchErrorMessage ? 'error' : 'empty');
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

  const handleRetryFetch = useCallback(() => {
    executeFetchAndProbe({ autoStart: true });
  }, [executeFetchAndProbe]);

  const handleRunTest = useCallback(() => {
    executeFetchAndProbe({ autoStart: true });
  }, [executeFetchAndProbe]);

  const handleAddCustomServer = useCallback(
    (newServer) => {
      setCustomServers((prev) => [...prev, newServer]);
      resetTestProgress();
      setPhase((prevPhase) =>
        prevPhase === 'loading' || prevPhase === 'testing' ? prevPhase : 'ready'
      );
    },
    [resetTestProgress]
  );

  const handleRemoveCustomServer = useCallback(
    (serverId) => {
      const nextCustom = customServersRef.current.filter(
        (item) => item.id !== serverId
      );
      setCustomServers(nextCustom);
      resetTestProgress();

      const remaining = mergeServerLists(backendServers, nextCustom);
      if (remaining.length === 0) {
        setPhase(backendError ? 'error' : 'empty');
      } else {
        setPhase('ready');
      }
    },
    [backendServers, backendError, resetTestProgress]
  );

  useEffect(() => {
    executeFetchAndProbe({ autoStart: true });
    return () => {
      runIdRef.current += 1;
      cancelActiveRun();
    };
  }, [executeFetchAndProbe, cancelActiveRun]);

  const nearestResult = rankedResults.find((item) => item.isNearest) ?? null;
  const isBusy = phase === 'loading' || phase === 'testing';

  return (
    <main className="app-container">
      <header className="app-header">
        <div>
          <h1>Server Latency Checker</h1>
          <p className="app-subtitle">
            Measures HTTP <code>/ping</code> round-trip timing from your browser
            (5 attempts per server; attempt 1 discarded for DNS/TLS warm-up;
            ranked by median latency).
          </p>
        </div>
        <RunControls
          phase={phase}
          hasRunOnce={hasRunOnce}
          hasServers={servers.length > 0}
          hasBackendError={Boolean(backendError)}
          onRunTest={handleRunTest}
          onRetryFetch={handleRetryFetch}
        />
      </header>

      <StatusMessage
        phase={phase}
        serverCount={servers.length}
        completedAttempts={completedAttempts}
        totalAttempts={totalAttempts}
        nearestResult={nearestResult}
        errorMessage={backendError}
        backendError={backendError}
      />

      <CustomServerForm
        existingServers={servers}
        disabled={isBusy}
        onAddServer={handleAddCustomServer}
      />

      {(phase === 'testing' || (phase === 'completed' && totalAttempts > 0)) && (
        <ProgressIndicator
          completed={completedAttempts}
          total={totalAttempts}
          isActive={phase === 'testing'}
        />
      )}

      <ResultsTable
        servers={servers}
        rankedResults={rankedResults}
        liveResultsById={liveResultsById}
        attemptProgressByServer={attemptProgressByServer}
        phase={phase}
        onRemoveCustomServer={handleRemoveCustomServer}
      />
    </main>
  );
}

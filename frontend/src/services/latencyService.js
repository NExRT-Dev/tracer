export const ATTEMPTS_PER_SERVER = 5;
export const REQUEST_TIMEOUT_MS = 3000;

function buildProbeUrl(baseUrl, attemptIndex, isReachabilityMode) {
  const normalizedBase = String(baseUrl).trim().replace(/\/+$/, '');
  const uniqueToken = `${Date.now()}-${attemptIndex}-${Math.random().toString(36).slice(2, 7)}`;
  if (isReachabilityMode) {
    return `${normalizedBase}/?t=${uniqueToken}`;
  }
  return `${normalizedBase}/ping?t=${uniqueToken}`;
}

/**
 * Performs a single timed HTTP probe with no-store caching and an independent timeout.
 * - Default ('ping-cors'): strict GET {url}/ping requiring 2xx response.ok.
 * - 'reachability': browser no-cors GET {url}/?t=... for public domains without CORS /ping.
 * Never throws; returns a structured attempt object.
 */
export async function probeServerOnce(
  server,
  { timeoutMs = REQUEST_TIMEOUT_MS, attemptIndex = 1, signal } = {}
) {
  if (signal?.aborted) {
    return {
      attemptIndex,
      ok: false,
      elapsedMs: null,
      error: 'Cancelled',
    };
  }

  const controller = new AbortController();
  let timedOut = false;

  const onParentAbort = () => {
    controller.abort();
  };

  if (signal) {
    signal.addEventListener('abort', onParentAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const isReachabilityMode = server.probeMode === 'reachability';
  const probeUrl = buildProbeUrl(server.url, attemptIndex, isReachabilityMode);
  const fetchOptions = isReachabilityMode
    ? { mode: 'no-cors', cache: 'no-store', signal: controller.signal }
    : { cache: 'no-store', signal: controller.signal };

  const startedAt = performance.now();

  try {
    const response = await fetch(probeUrl, fetchOptions);

    if (isReachabilityMode) {
      const elapsedMs = performance.now() - startedAt;
      if (response.type === 'opaque' || response.ok) {
        return {
          attemptIndex,
          ok: true,
          elapsedMs,
          error: null,
        };
      }
      return {
        attemptIndex,
        ok: false,
        elapsedMs: null,
        error: `HTTP ${response.status}`,
      };
    }

    await response.text();
    const elapsedMs = performance.now() - startedAt;

    if (!response.ok) {
      return {
        attemptIndex,
        ok: false,
        elapsedMs: null,
        error: `HTTP ${response.status}`,
      };
    }

    return {
      attemptIndex,
      ok: true,
      elapsedMs,
      error: null,
    };
  } catch (error) {
    if (timedOut) {
      return {
        attemptIndex,
        ok: false,
        elapsedMs: null,
        error: `Timeout (${timeoutMs} ms)`,
      };
    }

    if (signal?.aborted || error?.name === 'AbortError') {
      return {
        attemptIndex,
        ok: false,
        elapsedMs: null,
        error: 'Cancelled',
      };
    }

    return {
      attemptIndex,
      ok: false,
      elapsedMs: null,
      error: isReachabilityMode ? 'Network or CORP blocked' : 'Network or CORS error',
    };
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onParentAbort);
    }
  }
}

/**
 * Runs 5 sequential ping attempts for a single server.
 * Failed attempts do not stop remaining attempts unless the run is cancelled.
 */
export async function probeServer(
  server,
  {
    attempts = ATTEMPTS_PER_SERVER,
    timeoutMs = REQUEST_TIMEOUT_MS,
    onAttemptComplete,
    signal,
  } = {}
) {
  const results = [];

  for (let attemptIndex = 1; attemptIndex <= attempts; attemptIndex += 1) {
    if (signal?.aborted) {
      break;
    }

    const attempt = await probeServerOnce(server, {
      timeoutMs,
      attemptIndex,
      signal,
    });

    results.push(attempt);

    if (!signal?.aborted && typeof onAttemptComplete === 'function') {
      onAttemptComplete({ server, attempt });
    }
  }

  return {
    server,
    attempts: results,
  };
}

/**
 * Probes all configured servers in parallel, running 5 sequential attempts per server.
 * Failures are isolated per server so one offline server does not disrupt others.
 */
export async function probeAllServers(
  servers,
  {
    attempts = ATTEMPTS_PER_SERVER,
    timeoutMs = REQUEST_TIMEOUT_MS,
    onAttemptComplete,
    signal,
  } = {}
) {
  if (!Array.isArray(servers) || servers.length === 0) {
    return [];
  }

  const settled = await Promise.allSettled(
    servers.map((server) =>
      probeServer(server, {
        attempts,
        timeoutMs,
        onAttemptComplete,
        signal,
      })
    )
  );

  return settled.map((outcome, index) => {
    if (outcome.status === 'fulfilled') {
      return outcome.value;
    }
    return {
      server: servers[index],
      attempts: Array.from({ length: attempts }, (_, i) => ({
        attemptIndex: i + 1,
        ok: false,
        elapsedMs: null,
        error: 'Probe execution error',
      })),
    };
  });
}

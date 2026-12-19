export const ATTEMPTS_PER_SERVER = 5;
export const REQUEST_TIMEOUT_MS = 3000;

const RAW_API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

function getApiBaseUrl() {
  return String(RAW_API_BASE_URL).trim().replace(/\/+$/, '');
}

function buildPingUrl(baseUrl, attemptIndex) {
  const normalizedBase = String(baseUrl).trim().replace(/\/+$/, '');
  const uniqueToken = `${Date.now()}-${attemptIndex}-${Math.random().toString(36).slice(2, 7)}`;
  return `${normalizedBase}/ping?t=${uniqueToken}`;
}

function extractBackendErrorMessage(payload, status) {
  if (payload && typeof payload === 'object') {
    if (Array.isArray(payload.url) && payload.url.length > 0) {
      return String(payload.url[0]);
    }
    if (Array.isArray(payload.non_field_errors) && payload.non_field_errors.length > 0) {
      return String(payload.non_field_errors[0]);
    }
    if (typeof payload.detail === 'string' && payload.detail.trim()) {
      return payload.detail;
    }
    if (typeof payload.error === 'string' && payload.error.trim()) {
      return payload.error;
    }
  }
  return `Backend probe failed (HTTP ${status}).`;
}

/**
 * Performs a single timed HTTP GET {url}/ping probe with no-store caching and an independent timeout.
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

  const probeUrl = buildPingUrl(server.url, attemptIndex);
  const startedAt = performance.now();

  try {
    const response = await fetch(probeUrl, {
      cache: 'no-store',
      signal: controller.signal,
    });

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
      error: 'Network or CORS error',
    };
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onParentAbort);
    }
  }
}

/**
 * Probes a public domain via the Django backend endpoint POST /api/probe/.
 * Throws on network failure or backend validation (HTTP 4xx/5xx) errors.
 */
export async function probeDomainViaBackend(
  rawUrl,
  { label = '', signal, baseUrl = getApiBaseUrl() } = {}
) {
  const endpoint = `${baseUrl}/api/probe/`;

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: String(rawUrl ?? '').trim() }),
      cache: 'no-store',
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error;
    }
    throw new Error(
      `Unable to reach backend probe API (${endpoint || '/api/probe/'}). Make sure the backend server is running.`
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(`Backend probe failed (HTTP ${response.status}).`);
    }
    throw new Error('Backend probe API returned invalid JSON.');
  }

  if (!response.ok) {
    throw new Error(extractBackendErrorMessage(payload, response.status));
  }

  if (!payload || typeof payload.url !== 'string' || !Array.isArray(payload.results)) {
    throw new Error('Backend probe API returned an unexpected response shape.');
  }

  let hostname = payload.url;
  try {
    hostname = new URL(payload.url).host || payload.url;
  } catch {
    // Keep raw URL as display fallback
  }

  const attempts = payload.results.map((item, idx) => {
    const ok =
      Boolean(item?.success) &&
      typeof item?.response_time_ms === 'number' &&
      Number.isFinite(item.response_time_ms);

    return {
      attemptIndex: item?.attempt ?? idx + 1,
      ok,
      elapsedMs: ok ? item.response_time_ms : null,
      error: ok
        ? null
        : item?.error ||
          (typeof item?.status_code === 'number'
            ? `HTTP ${item.status_code}`
            : 'Probe failed'),
    };
  });

  const cleanLabel = typeof label === 'string' ? label.trim() : '';

  return {
    server: {
      id: `probe-${payload.url.toLowerCase()}`,
      name: cleanLabel || hostname,
      region: 'Backend Probe',
      url: payload.url,
      isBackendDomainProbe: true,
    },
    attempts,
  };
}

/**
 * Runs 5 sequential ping attempts for a configured server, or delegates
 * public-domain probes to the backend POST /api/probe/ endpoint.
 */
export async function probeServer(
  server,
  {
    attempts = ATTEMPTS_PER_SERVER,
    timeoutMs = REQUEST_TIMEOUT_MS,
    onAttemptComplete,
    signal,
    baseUrl = getApiBaseUrl(),
  } = {}
) {
  if (server?.isBackendDomainProbe) {
    try {
      const probed = await probeDomainViaBackend(server.rawInput || server.url, {
        label: server.name,
        signal,
        baseUrl,
      });

      const resolvedServer = { ...server, url: probed.server.url };
      if (!signal?.aborted && typeof onAttemptComplete === 'function') {
        probed.attempts.forEach((attempt) => {
          onAttemptComplete({ server: resolvedServer, attempt });
        });
      }

      return {
        server: resolvedServer,
        attempts: probed.attempts,
      };
    } catch (error) {
      if (error?.name === 'AbortError' || signal?.aborted) {
        return { server, attempts: [] };
      }

      const failedAttempts = Array.from({ length: attempts }, (_, idx) => ({
        attemptIndex: idx + 1,
        ok: false,
        elapsedMs: null,
        error: error?.message || 'Backend probe failed',
      }));

      if (typeof onAttemptComplete === 'function') {
        failedAttempts.forEach((attempt) => {
          onAttemptComplete({ server, attempt });
        });
      }

      return {
        server,
        attempts: failedAttempts,
      };
    }
  }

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

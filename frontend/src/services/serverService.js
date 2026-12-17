const RAW_API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

function getApiBaseUrl() {
  return String(RAW_API_BASE_URL).trim().replace(/\/+$/, '');
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateServerEntry(entry, index) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new Error(`Invalid server entry at index ${index}: expected an object.`);
  }

  const { id, name, region, url } = entry;

  if (!isNonEmptyString(id)) {
    throw new Error(`Invalid server entry at index ${index}: missing "id".`);
  }
  if (!isNonEmptyString(name)) {
    throw new Error(`Invalid server entry "${id}": missing "name".`);
  }
  if (!isNonEmptyString(region)) {
    throw new Error(`Invalid server entry "${id}": missing "region".`);
  }
  if (!isNonEmptyString(url) || !isValidHttpUrl(url.trim())) {
    throw new Error(`Invalid server entry "${id}": invalid "url".`);
  }

  return {
    id: id.trim(),
    name: name.trim(),
    region: region.trim(),
    url: url.trim().replace(/\/+$/, ''),
  };
}

/**
 * Fetches and validates the configured server list from GET /api/servers.
 * Skips malformed/invalid-URL entries with a warning instead of failing valid servers.
 * Never substitutes hardcoded fallback servers on failure.
 */
export async function fetchServers({
  signal,
  baseUrl = getApiBaseUrl(),
  onSkippedEntries,
} = {}) {
  const endpoint = `${baseUrl}/api/servers`;

  let response;
  try {
    response = await fetch(endpoint, {
      cache: 'no-store',
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error;
    }
    throw new Error(
      `Unable to reach server list API (${endpoint || '/api/servers'}). Check that the backend is running and CORS is enabled.`
    );
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch server list (HTTP ${response.status}).`);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Server list API returned invalid JSON.');
  }

  if (!Array.isArray(payload)) {
    throw new Error('Server list API must return a JSON array.');
  }

  const validServers = [];
  const skippedEntries = [];

  payload.forEach((entry, index) => {
    try {
      validServers.push(validateServerEntry(entry, index));
    } catch (error) {
      console.warn(error.message);
      skippedEntries.push({
        index,
        id: entry && typeof entry === 'object' ? entry.id : undefined,
        reason: error.message,
      });
    }
  });

  if (skippedEntries.length > 0 && typeof onSkippedEntries === 'function') {
    onSkippedEntries(skippedEntries);
  }

  return validServers;
}

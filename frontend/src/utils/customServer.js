const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

export const PROBE_MODE = {
  PING_CORS: 'ping-cors',
  PUBLIC_REACHABILITY: 'reachability',
};

function hasUrlScheme(raw) {
  return /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(raw);
}

function isLocalHostname(hostname) {
  const lower = String(hostname).toLowerCase();
  return LOCAL_HOSTS.has(lower) || lower.startsWith('127.');
}

function inferDefaultScheme(rawWithoutScheme) {
  const hostPart = rawWithoutScheme.split('/')[0].split(':')[0].toLowerCase();
  return isLocalHostname(hostPart) ? 'http://' : 'https://';
}

export function suggestProbeMode(rawUrl) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) {
    return PROBE_MODE.PUBLIC_REACHABILITY;
  }
  const withScheme = hasUrlScheme(trimmed)
    ? trimmed
    : `${inferDefaultScheme(trimmed)}${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    return isLocalHostname(parsed.hostname)
      ? PROBE_MODE.PING_CORS
      : PROBE_MODE.PUBLIC_REACHABILITY;
  } catch {
    return PROBE_MODE.PUBLIC_REACHABILITY;
  }
}

/**
 * Normalizes and validates a user-entered domain or server base URL.
 * Returns { server } on success or { error } on validation failure.
 */
export function buildCustomServer(
  { url: rawUrl, name: rawName = '', region: rawRegion = '', probeMode },
  existingServers = []
) {
  const trimmedUrl = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmedUrl) {
    return { error: 'Please enter a domain or server URL.' };
  }

  if (/\s/.test(trimmedUrl)) {
    return { error: 'URL must not contain spaces.' };
  }

  let candidateUrl = trimmedUrl;
  if (!hasUrlScheme(candidateUrl)) {
    const looksLikeHostPort = /^[a-zA-Z0-9.-]+:\d+(\/.*)?$/.test(candidateUrl);
    if (!looksLikeHostPort && /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(candidateUrl)) {
      return { error: 'Only http:// and https:// URLs are supported.' };
    }
    candidateUrl = `${inferDefaultScheme(candidateUrl)}${candidateUrl}`;
  }

  let parsed;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    return { error: 'Enter a valid domain or URL (e.g. https://example.com or localhost:4001).' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: 'Only http:// and https:// URLs are supported.' };
  }

  if (!parsed.hostname) {
    return { error: 'Enter a valid hostname.' };
  }

  const normalizedUrl = parsed.origin + parsed.pathname.replace(/\/+$/, '');
  const duplicate = existingServers.some(
    (item) => item.url.toLowerCase() === normalizedUrl.toLowerCase()
  );

  if (duplicate) {
    return { error: 'That server URL is already in the list.' };
  }

  const trimmedName = typeof rawName === 'string' ? rawName.trim() : '';
  const trimmedRegion = typeof rawRegion === 'string' ? rawRegion.trim() : '';
  const resolvedProbeMode =
    probeMode === PROBE_MODE.PING_CORS || probeMode === PROBE_MODE.PUBLIC_REACHABILITY
      ? probeMode
      : suggestProbeMode(normalizedUrl);

  return {
    server: {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName || parsed.host,
      region: trimmedRegion || 'Custom',
      url: normalizedUrl,
      isCustom: true,
      probeMode: resolvedProbeMode,
    },
  };
}

/**
 * Combines backend-configured servers and user-added custom servers,
 * deduplicating by normalized URL (backend entry takes precedence).
 */
export function mergeServerLists(backendServers = [], customServers = []) {
  const seenUrls = new Set(backendServers.map((s) => s.url.toLowerCase()));
  const uniqueCustom = customServers.filter((s) => !seenUrls.has(s.url.toLowerCase()));
  return [...backendServers, ...uniqueCustom];
}

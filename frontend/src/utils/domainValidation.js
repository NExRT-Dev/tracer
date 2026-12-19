function hasUrlScheme(raw) {
  return /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(raw);
}

function isLocalOrInternalHostname(hostname) {
  const lower = hostname.replace(/\.+$/, '').toLowerCase();
  return (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  );
}

function isPrivateOrReservedIpv4(hostname) {
  const parts = hostname.split('.');
  if (parts.length !== 4 || !parts.every((part) => /^\d+$/.test(part))) {
    return false;
  }
  const nums = parts.map(Number);
  if (nums.some((n) => n < 0 || n > 255)) {
    return false;
  }

  const [a, b] = nums;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

function isPrivateOrLoopbackIpv6(hostname) {
  const clean = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!clean.includes(':')) {
    return false;
  }
  return (
    clean === '::' ||
    clean === '::1' ||
    clean.startsWith('fc') ||
    clean.startsWith('fd') ||
    clean.startsWith('fe80:')
  );
}

/**
 * Validates and prepares a public domain input for backend POST /api/probe/.
 * Mirrors backend restrictions (ports 80/443 only; no localhost or private IPs).
 */
export function buildBackendDomainEntry(
  { url: rawUrl, label: rawLabel = '' },
  existingServers = []
) {
  const trimmedUrl = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmedUrl) {
    return { error: 'Please enter a public domain or URL.' };
  }

  if (/\s/.test(trimmedUrl)) {
    return { error: 'Domain or URL must not contain spaces.' };
  }

  let candidateUrl = trimmedUrl;
  if (!hasUrlScheme(candidateUrl)) {
    const looksLikeHostPort = /^[a-zA-Z0-9.-]+:\d+(\/.*)?$/.test(candidateUrl);
    if (!looksLikeHostPort && /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(candidateUrl)) {
      return { error: 'Only http:// and https:// URLs are supported.' };
    }
    candidateUrl = `https://${candidateUrl}`;
  }

  let parsed;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    return { error: 'Enter a valid domain or URL (e.g. google.com).' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: 'Only http:// and https:// URLs are supported.' };
  }

  if (parsed.username || parsed.password) {
    return { error: 'URLs containing credentials are not allowed.' };
  }

  if (!parsed.hostname) {
    return { error: 'Enter a valid domain name.' };
  }

  if (
    isLocalOrInternalHostname(parsed.hostname) ||
    isPrivateOrReservedIpv4(parsed.hostname) ||
    isPrivateOrLoopbackIpv6(parsed.hostname)
  ) {
    return {
      error:
        'Local and private addresses are not allowed for domain probing; add local servers to backend/servers.json.',
    };
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return {
      error: 'Only ports 80 and 443 are allowed for public domain probing.',
    };
  }

  const displayUrl = parsed.origin + parsed.pathname.replace(/\/+$/, '');
  const duplicate = existingServers.some(
    (item) => item.url.toLowerCase() === displayUrl.toLowerCase()
  );
  if (duplicate) {
    return { error: 'That domain is already in the list.' };
  }

  const cleanLabel = typeof rawLabel === 'string' ? rawLabel.trim() : '';

  return {
    server: {
      id: `probe-${displayUrl.toLowerCase()}`,
      name: cleanLabel || parsed.host,
      region: 'Backend Probe',
      url: displayUrl,
      rawInput: trimmedUrl,
      isBackendDomainProbe: true,
    },
  };
}

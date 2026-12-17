import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchServers } from './serverService.js';
import { probeAllServers, probeServer } from './latencyService.js';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('serverService', () => {
  it('fetches and normalizes valid server entries', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 'sg',
          name: 'Singapore',
          region: 'APAC',
          url: 'https://sg.example.com/',
        },
      ],
    });

    const servers = await fetchServers({ baseUrl: 'http://localhost:3000' });
    expect(servers).toEqual([
      {
        id: 'sg',
        name: 'Singapore',
        region: 'APAC',
        url: 'https://sg.example.com',
      },
    ]);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:3000/api/servers',
      expect.objectContaining({ cache: 'no-store' })
    );
  });

  it('rejects non-array server responses and skips invalid entries without failing valid ones', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ servers: [] }),
    });

    await expect(fetchServers({ baseUrl: '' })).rejects.toThrow(
      'Server list API must return a JSON array.'
    );

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const onSkippedEntries = vi.fn();

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { id: 'bad', name: 'Broken', region: 'EU', url: 'not-a-url' },
        { id: 'sg', name: 'Singapore', region: 'APAC', url: 'https://sg.example.com/' },
      ],
    });

    const servers = await fetchServers({ baseUrl: '' });
    expect(servers).toEqual([
      {
        id: 'sg',
        name: 'Singapore',
        region: 'APAC',
        url: 'https://sg.example.com',
      },
    ]);
  });

  it('skips invalid entries and returns valid servers', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { id: 'sg', name: 'Singapore', region: 'APAC', url: 'https://sg.example.com' },
        { id: 'bad', name: 'Bad Server', region: 'TEST', url: 'not-a-url' },
        { id: 'us', name: 'United States', region: 'NA', url: 'http://us.example.com' },
      ],
    });

    const servers = await fetchServers({ baseUrl: 'http://localhost:3000' });
    expect(servers).toEqual([
      { id: 'sg', name: 'Singapore', region: 'APAC', url: 'https://sg.example.com' },
      { id: 'us', name: 'United States', region: 'NA', url: 'http://us.example.com' },
    ]);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Skipping invalid server entry at index 1')
    );
    warnSpy.mockRestore();
  });

  it('throws on non-2xx responses without falling back to hardcoded servers', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
    });

    await expect(fetchServers({ baseUrl: '' })).rejects.toThrow('HTTP 503');
  });
});

describe('latencyService', () => {
  it('runs 5 sequential attempts and keeps probing after failed attempts', async () => {
    let callCount = 0;
    globalThis.fetch = vi.fn().mockImplementation(async () => {
      callCount += 1;
      if (callCount === 2) {
        return { ok: false, status: 500, text: async () => 'err' };
      }
      return { ok: true, status: 200, text: async () => '{"ok":true}' };
    });

    const server = { id: 'sg', name: 'Singapore', region: 'APAC', url: 'https://sg.example.com' };
    const result = await probeServer(server, { attempts: 5, timeoutMs: 3000 });

    expect(callCount).toBe(5);
    expect(result.attempts).toHaveLength(5);
    expect(result.attempts[0].ok).toBe(true);
    expect(result.attempts[1].ok).toBe(false);
    expect(result.attempts[1].elapsedMs).toBeNull();
    expect(result.attempts[1].error).toBe('HTTP 500');
    expect(result.attempts[4].ok).toBe(true);
  });

  it('isolates server failures across parallel server probes and tracks progress', async () => {
    globalThis.fetch = vi.fn().mockImplementation(async (url) => {
      if (String(url).includes('dead.example.com')) {
        throw new Error('Connection refused');
      }
      return { ok: true, status: 200, text: async () => '{"ok":true}' };
    });

    const servers = [
      { id: 'sg', name: 'Singapore', region: 'APAC', url: 'https://sg.example.com' },
      { id: 'dead', name: 'London', region: 'EU', url: 'https://dead.example.com' },
    ];

    let progressEvents = 0;
    const results = await probeAllServers(servers, {
      attempts: 5,
      onAttemptComplete: () => {
        progressEvents += 1;
      },
    });

    expect(progressEvents).toBe(10);
    expect(results).toHaveLength(2);
    expect(results[0].attempts.every((a) => a.ok)).toBe(true);
    expect(results[1].attempts.every((a) => !a.ok)).toBe(true);
  });

  it('returns empty array cleanly for empty server list', async () => {
    await expect(probeAllServers([])).resolves.toEqual([]);
  });

  it('probes public domains using no-cors reachability mode without /ping', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      type: 'opaque',
      ok: false,
      status: 0,
    });

    const server = {
      id: 'custom-1',
      name: 'www.google.com',
      region: 'Custom',
      url: 'https://www.google.com',
      probeMode: 'reachability',
    };

    const result = await probeServer(server, { attempts: 5 });
    expect(result.attempts).toHaveLength(5);
    expect(result.attempts.every((a) => a.ok && typeof a.elapsedMs === 'number')).toBe(true);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/^https:\/\/www\.google\.com\/\?t=/),
      expect.objectContaining({ mode: 'no-cors', cache: 'no-store' })
    );
  });
});

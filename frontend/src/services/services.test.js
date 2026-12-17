import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchServers } from './serverService.js';
import {
  probeAllServers,
  probeDomainViaBackend,
  probeServer,
} from './latencyService.js';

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

  it('delegates public domain probing to backend POST /api/probe/ and maps attempts', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        url: 'https://google.com',
        total_attempts: 5,
        successful_attempts: 4,
        failed_attempts: 1,
        results: [
          { attempt: 1, success: true, status_code: 200, response_time_ms: 140.5, error: null },
          { attempt: 2, success: true, status_code: 200, response_time_ms: 82.1, error: null },
          { attempt: 3, success: true, status_code: 200, response_time_ms: 91.4, error: null },
          { attempt: 4, success: false, status_code: null, response_time_ms: null, error: 'Request timed out.' },
          { attempt: 5, success: true, status_code: 200, response_time_ms: 88.0, error: null },
        ],
      }),
    });

    const probed = await probeDomainViaBackend('google.com', {
      label: 'Google',
      baseUrl: 'http://127.0.0.1:8000',
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://127.0.0.1:8000/api/probe/',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'google.com' }),
        cache: 'no-store',
      })
    );
    expect(probed.server).toMatchObject({
      name: 'Google',
      region: 'Backend Probe',
      url: 'https://google.com',
      isBackendDomainProbe: true,
    });
    expect(probed.attempts).toEqual([
      { attemptIndex: 1, ok: true, elapsedMs: 140.5, error: null },
      { attemptIndex: 2, ok: true, elapsedMs: 82.1, error: null },
      { attemptIndex: 3, ok: true, elapsedMs: 91.4, error: null },
      { attemptIndex: 4, ok: false, elapsedMs: null, error: 'Request timed out.' },
      { attemptIndex: 5, ok: true, elapsedMs: 88.0, error: null },
    ]);
  });

  it('surfaces backend validation errors from POST /api/probe/', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        url: ['Local and internal hostnames are not allowed.'],
      }),
    });

    await expect(
      probeDomainViaBackend('localhost:8000', { baseUrl: 'http://127.0.0.1:8000' })
    ).rejects.toThrow('Local and internal hostnames are not allowed.');
  });
});

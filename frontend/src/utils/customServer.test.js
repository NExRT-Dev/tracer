import { describe, expect, it } from 'vitest';
import {
  PROBE_MODE,
  buildCustomServer,
  mergeServerLists,
  suggestProbeMode,
} from './customServer.js';

describe('customServer helpers', () => {
  it('adds https:// to bare domain names and defaults to public reachability mode', () => {
    const result = buildCustomServer({ url: 'www.google.com/' });

    expect(result.error).toBeUndefined();
    expect(result.server).toMatchObject({
      name: 'www.google.com',
      region: 'Custom',
      url: 'https://www.google.com',
      isCustom: true,
      probeMode: PROBE_MODE.PUBLIC_REACHABILITY,
    });
  });

  it('adds http:// to localhost with port and defaults to ping-cors mode', () => {
    const result = buildCustomServer({ url: 'localhost:4001', name: 'Local Mock' });

    expect(result.error).toBeUndefined();
    expect(result.server).toMatchObject({
      name: 'Local Mock',
      region: 'Custom',
      url: 'http://localhost:4001',
      isCustom: true,
      probeMode: PROBE_MODE.PING_CORS,
    });
    expect(suggestProbeMode('127.0.0.1:3000')).toBe(PROBE_MODE.PING_CORS);
    expect(suggestProbeMode('cloudflare.com')).toBe(PROBE_MODE.PUBLIC_REACHABILITY);
  });

  it('rejects empty input, unsupported schemes, and duplicate URLs', () => {
    expect(buildCustomServer({ url: '   ' }).error).toBe(
      'Please enter a domain or server URL.'
    );
    expect(buildCustomServer({ url: 'ftp://example.com' }).error).toBe(
      'Only http:// and https:// URLs are supported.'
    );
    expect(
      buildCustomServer(
        { url: 'https://sg.example.com/' },
        [{ id: 'sg', name: 'Singapore', region: 'APAC', url: 'https://sg.example.com' }]
      ).error
    ).toBe('That server URL is already in the list.');
  });

  it('merges backend and custom servers without duplicating URLs', () => {
    const backend = [
      { id: 'sg', name: 'Singapore', region: 'APAC', url: 'https://sg.example.com' },
    ];
    const custom = [
      { id: 'c1', name: 'SG Custom', region: 'Custom', url: 'https://sg.example.com', isCustom: true },
      { id: 'c2', name: 'Local', region: 'Custom', url: 'http://localhost:4002', isCustom: true },
    ];

    const merged = mergeServerLists(backend, custom);
    expect(merged.map((s) => s.id)).toEqual(['sg', 'c2']);
  });
});

import { describe, expect, it } from 'vitest';
import { buildBackendDomainEntry } from './domainValidation.js';

describe('domainValidation', () => {
  it('accepts valid public domains and defaults scheme to https://', () => {
    const result = buildBackendDomainEntry({ url: 'google.com', label: 'Google' });
    expect(result.error).toBeUndefined();
    expect(result.server).toMatchObject({
      name: 'Google',
      region: 'Backend Probe',
      url: 'https://google.com',
      rawInput: 'google.com',
      isBackendDomainProbe: true,
    });
  });

  it('allows explicit ports 80 and 443 on public domains', () => {
    expect(buildBackendDomainEntry({ url: 'https://example.com:443' }).error).toBeUndefined();
    expect(buildBackendDomainEntry({ url: 'http://example.com:80' }).error).toBeUndefined();
  });

  it('rejects localhost, private IPs, and non-80/443 ports upfront', () => {
    expect(buildBackendDomainEntry({ url: 'localhost:8000' }).error).toMatch(
      /Local and private addresses are not allowed/
    );
    expect(buildBackendDomainEntry({ url: 'http://127.0.0.1:8000' }).error).toMatch(
      /Local and private addresses are not allowed/
    );
    expect(buildBackendDomainEntry({ url: 'http://192.168.1.10' }).error).toMatch(
      /Local and private addresses are not allowed/
    );
    expect(buildBackendDomainEntry({ url: 'https://example.com:8080' }).error).toBe(
      'Only ports 80 and 443 are allowed for public domain probing.'
    );
  });

  it('rejects empty, spaces, unsupported schemes, credentials, and duplicates', () => {
    expect(buildBackendDomainEntry({ url: '   ' }).error).toBe(
      'Please enter a public domain or URL.'
    );
    expect(buildBackendDomainEntry({ url: 'my site.com' }).error).toBe(
      'Domain or URL must not contain spaces.'
    );
    expect(buildBackendDomainEntry({ url: 'ftp://example.com' }).error).toBe(
      'Only http:// and https:// URLs are supported.'
    );
    expect(buildBackendDomainEntry({ url: 'https://user:pass@example.com' }).error).toBe(
      'URLs containing credentials are not allowed.'
    );
    expect(
      buildBackendDomainEntry(
        { url: 'https://google.com/' },
        [{ id: 'g', name: 'Google', url: 'https://google.com' }]
      ).error
    ).toBe('That domain is already in the list.');
  });
});

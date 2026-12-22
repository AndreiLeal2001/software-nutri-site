import { describe, expect, it } from 'vitest';
import { guard, LOCAL_ACTOR } from '../src/lib/guard.ts';
import { applySecurityHeaders } from '../src/lib/headers.ts';

const req = (url: string, init?: RequestInit) => new Request(url, init);

describe('guard', () => {
  it('rejects every request in a production build, even on localhost', () => {
    for (const url of ['https://admin.example.org/', 'http://localhost:4322/']) {
      expect(guard(req(url), false)).toMatchObject({ ok: false, status: 503 });
    }
  });

  it('allows local reads with the local identity', () => {
    expect(guard(req('http://localhost:4322/'), true)).toEqual({ ok: true, actor: LOCAL_ACTOR });
  });

  it('rejects other hostnames in dev (LAN exposure, DNS rebinding)', () => {
    expect(guard(req('http://192.168.0.10:4322/'), true)).toMatchObject({ ok: false, status: 403 });
    expect(guard(req('http://localhost.evil.example/'), true)).toMatchObject({ ok: false, status: 403 });
  });

  it.each([undefined, 'null', 'https://evil.example', 'http://localhost:4321'])(
    'rejects a state change with origin %s',
    (origin) => {
      const headers: Record<string, string> = origin === undefined ? {} : { origin };
      const result = guard(req('http://localhost:4322/api/posts', { method: 'POST', headers }), true);
      expect(result).toMatchObject({ ok: false, status: 403 });
    },
  );

  it('accepts a state change from the same origin', () => {
    const headers = { origin: 'http://localhost:4322' };
    expect(guard(req('http://localhost:4322/api/posts', { method: 'POST', headers }), true).ok).toBe(true);
  });
});

describe('applySecurityHeaders', () => {
  it('sets a CSP without unsafe-inline and keeps the panel out of search engines', () => {
    const headers = new Headers();
    applySecurityHeaders(headers, true);
    expect(headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(headers.get('content-security-policy')).not.toContain('unsafe');
    expect(headers.get('x-robots-tag')).toContain('noindex');
    expect(headers.get('cache-control')).toBe('no-store');
  });
});

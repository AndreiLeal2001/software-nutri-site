export const LOCAL_ACTOR = 'local@localhost';

export type GuardResult = { ok: true; actor: string } | { ok: false; status: 403 | 503; message: string };

const SAFE_METHODS = new Set(['GET', 'HEAD']);

/**
 * Decides whether a request may reach the panel. Fails closed: until Cloudflare Access is wired in
 * (P3), a production build rejects everything. `isDev` must be `import.meta.env.DEV`, a build-time
 * constant, so the local identity cannot be switched on in a deployed Worker.
 */
export function guard(request: Request, isDev: boolean): GuardResult {
  if (!isDev) return { ok: false, status: 503, message: 'Login ainda não configurado.' };

  const url = new URL(request.url);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    return { ok: false, status: 403, message: 'O modo local só responde em localhost.' };
  }
  // CSRF: every state change must come from the panel's own origin.
  if (!SAFE_METHODS.has(request.method) && request.headers.get('origin') !== url.origin) {
    return { ok: false, status: 403, message: 'Origem não permitida.' };
  }
  return { ok: true, actor: LOCAL_ACTOR };
}

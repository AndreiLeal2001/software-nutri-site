import type { z } from 'astro/zod';
import { env } from 'cloudflare:workers';
import type { APIContext, APIRoute } from 'astro';
import { todayInSaoPaulo } from './dates.ts';
import { StoreError, type Context } from './store.ts';

export const json = (data: unknown, status = 200): Response => Response.json(data, { status });

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function context(api: APIContext): Context {
  const now = new Date();
  return { db: env.DB, actor: api.locals.actor, now, today: todayInSaoPaulo(now) };
}

const MAX_JSON_CHARS = 400_000;

export async function readJson<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  if (request.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json') {
    throw new HttpError(415, 'Formato não aceito.');
  }
  const raw = await request.text();
  if (raw.length > MAX_JSON_CHARS) throw new HttpError(413, 'O conteúdo é grande demais.');
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'Conteúdo inválido.');
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => i.path.map(String).join('.')))].join(', ');
    throw new HttpError(400, `Dados inválidos: ${fields || 'formato'}.`);
  }
  return parsed.data;
}

export function idParam(api: APIContext): string {
  const id = api.params['id'] ?? '';
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new HttpError(404, 'Não encontrado.');
  return id;
}

/** Maps known errors to safe messages; anything else is logged and hidden from the client. */
export function route(handler: (api: APIContext) => Promise<Response>): APIRoute {
  return async (api) => {
    try {
      return await handler(api);
    } catch (err) {
      if (err instanceof StoreError) return json({ message: err.message, pending: err.pending }, err.status);
      if (err instanceof HttpError) return json({ message: err.message }, err.status);
      console.error(
        JSON.stringify({
          level: 'error',
          method: api.request.method,
          route: api.routePattern,
          error: err instanceof Error ? (err.stack ?? err.message) : String(err),
        }),
      );
      return json({ message: 'Algo deu errado. Tente de novo em instantes.' }, 500);
    }
  };
}

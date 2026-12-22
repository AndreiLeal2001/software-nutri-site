import { defineMiddleware } from 'astro:middleware';
import { guard } from './lib/guard.ts';
import { applySecurityHeaders } from './lib/headers.ts';

export const onRequest = defineMiddleware(async (context, next) => {
  const result = guard(context.request, import.meta.env.DEV);
  let response: Response;
  if (result.ok) {
    context.locals.actor = result.actor;
    response = await next();
  } else {
    response = new Response(result.message, {
      status: result.status,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  // Responses may carry immutable headers; copy before adding ours.
  const headers = new Headers(response.headers);
  applySecurityHeaders(headers, !import.meta.env.DEV);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
});

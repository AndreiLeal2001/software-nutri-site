import { Buffer } from 'node:buffer';
import { context, idParam, route } from '../../../lib/http.ts';
import { getImage } from '../../../lib/store.ts';

export const GET = route(async (api) => {
  const base64 = await getImage(context(api).db, idParam(api));
  return new Response(Buffer.from(base64, 'base64'), {
    // Images never change once uploaded; "private" keeps drafts out of shared caches.
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=31536000, immutable' },
  });
});

import { json, readJson, route } from '../../lib/http.ts';
import { previewInput } from '../../lib/post.ts';
import { renderPreview } from '../../lib/preview.ts';

export const POST = route(async (api) => {
  const { body } = await readJson(api.request, previewInput);
  return json({ html: renderPreview(body) });
});

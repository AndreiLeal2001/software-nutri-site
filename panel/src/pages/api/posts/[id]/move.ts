import { context, idParam, json, readJson, route } from '../../../../lib/http.ts';
import { moveInput } from '../../../../lib/post.ts';
import { movePost } from '../../../../lib/store.ts';

export const POST = route(async (api) => {
  const move = await readJson(api.request, moveInput);
  return json(await movePost(context(api), idParam(api), move));
});

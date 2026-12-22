import { context, json, readJson, route } from '../../../lib/http.ts';
import { createInput } from '../../../lib/post.ts';
import { createPost } from '../../../lib/store.ts';

export const POST = route(async (api) => {
  const { title } = await readJson(api.request, createInput);
  return json(await createPost(context(api), title), 201);
});

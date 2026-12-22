import { context, json, readJson, route } from '../../lib/http.ts';
import { authorInput } from '../../lib/post.ts';
import { saveAuthor } from '../../lib/store.ts';

export const PUT = route(async (api) => {
  const author = await readJson(api.request, authorInput);
  await saveAuthor(context(api), author);
  return json(author);
});

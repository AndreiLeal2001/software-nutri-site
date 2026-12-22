import { context, idParam, json, readJson, route } from '../../../../lib/http.ts';
import { postInput, versionInput } from '../../../../lib/post.ts';
import { deletePost, getPending, getPost, updatePost } from '../../../../lib/store.ts';

export const GET = route(async (api) => json(await getPost(context(api).db, idParam(api))));

export const PUT = route(async (api) => {
  const ctx = context(api);
  const post = await updatePost(ctx, idParam(api), await readJson(api.request, postInput));
  return json({ post, pending: await getPending(ctx.db, post, ctx.today) });
});

export const DELETE = route(async (api) => {
  const { version } = await readJson(api.request, versionInput);
  await deletePost(context(api), idParam(api), version);
  return new Response(null, { status: 204 });
});

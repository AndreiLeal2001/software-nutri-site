import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Post, PostInput } from '../src/lib/post.ts';
import * as store from '../src/lib/store.ts';
import { AUTHOR, contextFor, readyPost } from './fixtures.ts';
import { openTestDb, type TestDb } from './helpers.ts';

let t: TestDb;
let ctx: store.Context;
beforeAll(async () => {
  t = await openTestDb();
  ctx = contextFor(t.db);
});
afterAll(async () => {
  await t.dispose();
});
beforeEach(() => store.saveAuthor(ctx, AUTHOR));

const actions = async (id: string) => {
  const { results } = await t.db
    .prepare('SELECT action FROM audit_log WHERE post_id = ? ORDER BY id')
    .bind(id)
    .all<{ action: string }>();
  return results.map((r) => r.action);
};

const inputFrom = (post: Post, over: Partial<PostInput> = {}): PostInput => {
  const { title, summary, coverAlt, body, references, nextReviewOn } = readyPost();
  return {
    version: post.version,
    title,
    summary,
    category: 'geral',
    coverImageId: post.coverImageId,
    coverAlt,
    body,
    references,
    nextReviewOn,
    ...over,
  };
};

/** A complete post sitting in review. */
async function inReview(): Promise<Post> {
  const created = await store.createPost(ctx, 'Novo');
  const coverImageId = await store.addImage(ctx, created.id, { width: 1, height: 1, base64: 'AA==' });
  const saved = await store.updatePost(ctx, created.id, inputFrom(created, { coverImageId }));
  return store.movePost(ctx, saved.id, { version: saved.version, to: 'review' });
}
const publish = (p: Post) =>
  store.movePost(ctx, p.id, { version: p.version, to: 'published', confirmed: true });

describe('editing', () => {
  it('saves an incomplete draft', async () => {
    const post = await store.createPost(ctx, 'Só o título');
    const saved = await store.updatePost(ctx, post.id, inputFrom(post, { body: '', references: [] }));
    expect(saved.version).toBe(2);
  });

  it('refuses a stale version, keeps the newer text and writes no audit entry', async () => {
    const post = await store.createPost(ctx, 'A');
    await store.updatePost(ctx, post.id, inputFrom(post, { title: 'Nova' }));
    await expect(store.updatePost(ctx, post.id, inputFrom(post, { title: 'Velha' }))).rejects.toMatchObject({
      status: 409,
    });
    expect((await store.getPost(t.db, post.id)).title).toBe('Nova');
    expect(await actions(post.id)).toEqual(['post.create', 'post.update']);
  });

  it('refuses a cover image that belongs to another post', async () => {
    const [a, b] = [await store.createPost(ctx, 'A'), await store.createPost(ctx, 'B')];
    const coverImageId = await store.addImage(ctx, a.id, { width: 1, height: 1, base64: 'AA==' });
    await expect(store.updatePost(ctx, b.id, inputFrom(b, { coverImageId }))).rejects.toMatchObject({
      status: 422,
    });
  });

  it('answers 404 for an unknown post', async () => {
    await expect(store.getPost(t.db, crypto.randomUUID())).rejects.toMatchObject({ status: 404 });
  });
});

describe('approval', () => {
  it('needs explicit confirmation', async () => {
    const p = await inReview();
    await expect(store.movePost(ctx, p.id, { version: p.version, to: 'published' })).rejects.toMatchObject({
      status: 422,
    });
  });

  it('is blocked while something is pending, even if the client says it is confirmed', async () => {
    const draft = await store.createPost(ctx, 'Vazio');
    const review = await store.movePost(ctx, draft.id, { version: 1, to: 'review' });
    await expect(publish(review)).rejects.toMatchObject({ status: 422 });
    expect((await store.getPost(t.db, draft.id)).status).toBe('review');
  });

  it('cannot skip the review column', async () => {
    const draft = await store.createPost(ctx, 'Direto');
    await expect(publish(draft)).rejects.toMatchObject({ status: 409 });
  });

  it('freezes a revision that later edits do not touch, and keeps the slug and first date', async () => {
    const live = await publish(await inReview());
    expect(live).toMatchObject({ status: 'published', firstApprovedOn: '2026-12-22' });
    const read = () =>
      t.db
        .prepare('SELECT snapshot FROM revisions WHERE id = ?')
        .bind(live.liveRevisionId)
        .first<string>('snapshot');
    const before = await read();

    await expect(store.updatePost(ctx, live.id, inputFrom(live))).rejects.toMatchObject({ status: 409 });
    const draft = await store.movePost(ctx, live.id, { version: live.version, to: 'draft' });
    expect(draft.liveRevisionId).toBe(live.liveRevisionId);
    const edited = await store.updatePost(ctx, live.id, inputFrom(draft, { title: 'Outro título' }));
    expect(await read()).toBe(before);

    const later = { ...ctx, now: new Date('2027-01-10T15:00:00Z'), today: '2027-01-10' };
    const review = await store.movePost(later, live.id, { version: edited.version, to: 'review' });
    const again = await store.movePost(later, live.id, {
      version: review.version,
      to: 'published',
      confirmed: true,
    });
    expect(again).toMatchObject({ slug: live.slug, firstApprovedOn: '2026-12-22' });
    const snapshot = await t.db
      .prepare('SELECT snapshot FROM revisions WHERE id = ?')
      .bind(again.liveRevisionId)
      .first<string>('snapshot');
    expect(JSON.parse(snapshot ?? '{}')).toMatchObject({
      frontMatter: { title: 'Outro título', publishedAt: '2026-12-22', reviewedAt: '2027-01-10' },
    });
  });

  it('stops pointing to a live revision once archived, even after reopening', async () => {
    const live = await publish(await inReview());
    const archived = await store.movePost(ctx, live.id, { version: live.version, to: 'archived' });
    const reopened = await store.movePost(ctx, live.id, { version: archived.version, to: 'draft' });
    expect(reopened).toMatchObject({ liveRevisionId: null, firstApprovedOn: '2026-12-22', slug: live.slug });
    await expect(store.deletePost(ctx, live.id, reopened.version)).rejects.toMatchObject({ status: 409 });
  });

  it('gives posts with the same title different addresses', async () => {
    const [a, b] = [await publish(await inReview()), await publish(await inReview())];
    expect(a.slug).not.toBe(b.slug);
  });

  it('approves once when two requests race', async () => {
    const p = await inReview();
    const results = await Promise.allSettled([publish(p), publish(p)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const total = await t.db
      .prepare('SELECT count(*) AS n FROM revisions WHERE post_id = ?')
      .bind(p.id)
      .first<number>('n');
    expect(total).toBe(1);
  });
});

describe('deleting', () => {
  it('removes a draft that was never approved, with its images', async () => {
    const post = await store.createPost(ctx, 'Descartar');
    const image = await store.addImage(ctx, post.id, { width: 1, height: 1, base64: 'AA==' });
    await store.deletePost(ctx, post.id, post.version);
    await expect(store.getPost(t.db, post.id)).rejects.toMatchObject({ status: 404 });
    await expect(store.getImage(t.db, image)).rejects.toMatchObject({ status: 404 });
    expect(await actions(post.id)).toContain('post.delete');
  });

  it('refuses once a version was approved', async () => {
    const live = await publish(await inReview());
    const draft = await store.movePost(ctx, live.id, { version: live.version, to: 'draft' });
    await expect(store.deletePost(ctx, draft.id, draft.version)).rejects.toMatchObject({ status: 409 });
  });
});

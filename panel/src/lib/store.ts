import { slugify, uniqueSlug } from './slug.ts';
import type { Author, Post, PostInput, Reference } from './post.ts';
import { pendingItems, toFrontMatter, type Pending } from './validation.ts';
import { canEdit, canMove, type Status } from './workflow.ts';

export class StoreError extends Error {
  readonly status: 404 | 409 | 422;
  readonly pending: Pending[];
  constructor(status: 404 | 409 | 422, message: string, pending: Pending[] = []) {
    super(message);
    this.status = status;
    this.pending = pending;
  }
}

const notFound = () => new StoreError(404, 'Post não encontrado.');
const conflict = () =>
  new StoreError(409, 'Este post mudou em outra janela. Recarregue a página antes de continuar.');

interface Row {
  id: string;
  slug: string | null;
  status: Status;
  version: number;
  title: string;
  summary: string;
  category: string;
  cover_image_id: string | null;
  cover_alt: string;
  body: string;
  refs: string;
  next_review_on: string | null;
  first_approved_on: string | null;
  live_revision_id: string | null;
  updated_at: string;
  updated_by: string;
}

const toPost = (r: Row): Post => ({
  id: r.id,
  slug: r.slug,
  status: r.status,
  version: r.version,
  title: r.title,
  summary: r.summary,
  category: r.category,
  coverImageId: r.cover_image_id,
  coverAlt: r.cover_alt,
  body: r.body,
  references: JSON.parse(r.refs) as Reference[],
  nextReviewOn: r.next_review_on,
  firstApprovedOn: r.first_approved_on,
  liveRevisionId: r.live_revision_id,
  updatedAt: r.updated_at,
  updatedBy: r.updated_by,
});

export interface Context {
  db: D1Database;
  actor: string;
  now: Date;
  /** Calendar date in São Paulo. */
  today: string;
}

/**
 * Audit entry for the statement right before it in the same batch. `changes() = 1` makes it a no-op
 * when that statement matched nothing, so a lost race leaves no false trail.
 */
function audit(ctx: Context, action: string, postId: string | null, detail: object = {}) {
  return ctx.db
    .prepare(
      'INSERT INTO audit_log (at, actor, action, post_id, detail) SELECT ?, ?, ?, ?, ? WHERE changes() = 1',
    )
    .bind(ctx.now.toISOString(), ctx.actor, action, postId, JSON.stringify(detail));
}

const changed = (results: D1Result[]): boolean => results[0]?.meta.changes === 1;

export async function listPosts(db: D1Database): Promise<Post[]> {
  const { results } = await db.prepare('SELECT * FROM posts ORDER BY updated_at DESC').all<Row>();
  return results.map(toPost);
}

export async function getPost(db: D1Database, id: string): Promise<Post> {
  const row = await db.prepare('SELECT * FROM posts WHERE id = ?').bind(id).first<Row>();
  if (row === null) throw notFound();
  return toPost(row);
}

export async function getAuthor(db: D1Database): Promise<Author> {
  const row = await db.prepare('SELECT name, crn FROM author WHERE id = 1').first<Author>();
  return row ?? { name: '', crn: '' };
}

export async function saveAuthor(ctx: Context, author: Author): Promise<void> {
  await ctx.db.batch([
    ctx.db.prepare('UPDATE author SET name = ?, crn = ? WHERE id = 1').bind(author.name, author.crn),
    audit(ctx, 'author.update', null, author),
  ]);
}

/** Image ids grouped by post. */
export async function imageIdsByPost(db: D1Database): Promise<Map<string, Set<string>>> {
  const { results } = await db
    .prepare('SELECT id, post_id FROM images')
    .all<{ id: string; post_id: string }>();
  const map = new Map<string, Set<string>>();
  for (const { id, post_id } of results) {
    const set = map.get(post_id) ?? new Set<string>();
    map.set(post_id, set.add(id));
  }
  return map;
}

async function imageIds(db: D1Database, postId: string): Promise<Set<string>> {
  const { results } = await db
    .prepare('SELECT id FROM images WHERE post_id = ?')
    .bind(postId)
    .all<{ id: string }>();
  return new Set(results.map((r) => r.id));
}

export async function getPending(db: D1Database, post: Post, today: string): Promise<Pending[]> {
  return pendingItems(post, await getAuthor(db), await imageIds(db, post.id), today);
}

export async function createPost(ctx: Context, title: string): Promise<Post> {
  const id = crypto.randomUUID();
  const at = ctx.now.toISOString();
  await ctx.db.batch([
    ctx.db
      .prepare('INSERT INTO posts (id, title, created_at, updated_at, updated_by) VALUES (?, ?, ?, ?, ?)')
      .bind(id, title, at, at, ctx.actor),
    audit(ctx, 'post.create', id, { title }),
  ]);
  return getPost(ctx.db, id);
}

export async function updatePost(ctx: Context, id: string, input: PostInput): Promise<Post> {
  const post = await getPost(ctx.db, id);
  if (!canEdit(post.status)) {
    throw new StoreError(409, 'Para editar, mova o post de volta para Rascunho.');
  }
  if (input.coverImageId !== null && !(await imageIds(ctx.db, id)).has(input.coverImageId)) {
    throw new StoreError(422, 'A imagem de capa não pertence a este post.');
  }
  const results = await ctx.db.batch([
    ctx.db
      .prepare(
        `UPDATE posts SET title = ?, summary = ?, category = ?, cover_image_id = ?, cover_alt = ?, body = ?,
           refs = ?, next_review_on = ?, updated_at = ?, updated_by = ?, version = version + 1
         WHERE id = ? AND version = ? AND status IN ('draft', 'review')`,
      )
      .bind(
        input.title,
        input.summary,
        input.category,
        input.coverImageId,
        input.coverAlt,
        input.body,
        JSON.stringify(input.references),
        input.nextReviewOn,
        ctx.now.toISOString(),
        ctx.actor,
        id,
        input.version,
      ),
    audit(ctx, 'post.update', id, { fromVersion: input.version }),
  ]);
  if (!changed(results)) throw conflict();
  return getPost(ctx.db, id);
}

export async function movePost(
  ctx: Context,
  id: string,
  move: { version: number; to: Status; confirmed?: boolean | undefined },
): Promise<Post> {
  const post = await getPost(ctx.db, id);
  if (post.version !== move.version) throw conflict();
  if (!canMove(post.status, move.to)) throw new StoreError(409, 'Esta mudança de coluna não é permitida.');
  if (move.to === 'published') return approve(ctx, post, move.confirmed === true);

  const results = await ctx.db.batch([
    ctx.db
      .prepare(
        `UPDATE posts SET status = ?1, updated_at = ?2, updated_by = ?3, version = version + 1,
           live_revision_id = CASE ?1 WHEN 'archived' THEN NULL ELSE live_revision_id END
         WHERE id = ?4 AND version = ?5`,
      )
      .bind(move.to, ctx.now.toISOString(), ctx.actor, id, move.version),
    audit(ctx, 'post.move', id, { from: post.status, to: move.to }),
  ]);
  if (!changed(results)) throw conflict();
  return getPost(ctx.db, id);
}

/** Freezes the post into an immutable revision, the only thing publishing will read (P2). */
async function approve(ctx: Context, post: Post, confirmed: boolean): Promise<Post> {
  if (!confirmed) throw new StoreError(422, 'Confirme as conferências antes de publicar.');
  const author = await getAuthor(ctx.db);
  const pending = pendingItems(post, author, await imageIds(ctx.db, post.id), ctx.today);
  if (pending.length > 0) throw new StoreError(422, 'Ainda há itens pendentes.', pending);

  let slug = post.slug;
  if (slug === null) {
    const { results } = await ctx.db
      .prepare('SELECT slug FROM posts WHERE slug IS NOT NULL')
      .all<{ slug: string }>();
    slug = uniqueSlug(slugify(post.title), new Set(results.map((r) => r.slug)));
  }

  const revisionId = crypto.randomUUID();
  const at = ctx.now.toISOString();
  const snapshot = JSON.stringify({
    slug,
    frontMatter: toFrontMatter(post, author, ctx.today),
    body: post.body,
  });
  let results: D1Result[];
  try {
    results = await ctx.db.batch([
      ctx.db
        .prepare(
          `UPDATE posts SET status = 'published', slug = ?, first_approved_on = coalesce(first_approved_on, ?),
             live_revision_id = ?, updated_at = ?, updated_by = ?, version = version + 1
           WHERE id = ? AND version = ? AND status = 'review'`,
        )
        .bind(slug, ctx.today, revisionId, at, ctx.actor, post.id, post.version),
      ctx.db
        .prepare(
          `INSERT INTO revisions (id, post_id, snapshot, approved_at, approved_by)
           SELECT ?, ?, ?, ?, ? WHERE changes() = 1`,
        )
        .bind(revisionId, post.id, snapshot, at, ctx.actor),
      audit(ctx, 'post.approve', post.id, { revisionId, slug }),
    ]);
  } catch (err) {
    // Another post took the same slug between the read and the write.
    if (err instanceof Error && err.message.includes('UNIQUE constraint failed: posts.slug'))
      throw conflict();
    throw err;
  }
  if (!changed(results)) throw conflict();
  return getPost(ctx.db, post.id);
}

/** Only drafts that were never approved can be deleted; everything else is archived. */
export async function deletePost(ctx: Context, id: string, version: number): Promise<void> {
  const post = await getPost(ctx.db, id);
  if (post.status !== 'draft' || post.firstApprovedOn !== null) {
    throw new StoreError(409, 'Só é possível excluir rascunhos que nunca foram aprovados. Arquive o post.');
  }
  if (post.version !== version) throw conflict();
  const results = await ctx.db.batch([
    ctx.db
      .prepare(
        'DELETE FROM images WHERE post_id = ?1 AND EXISTS (SELECT 1 FROM posts WHERE id = ?1 AND version = ?2)',
      )
      .bind(id, version),
    ctx.db.prepare('DELETE FROM posts WHERE id = ? AND version = ?').bind(id, version),
    audit(ctx, 'post.delete', id, { title: post.title }),
  ]);
  if (results[1]?.meta.changes !== 1) throw conflict();
}

const MAX_IMAGES_PER_POST = 20;

export async function addImage(
  ctx: Context,
  postId: string,
  image: { width: number; height: number; base64: string },
): Promise<string> {
  const post = await getPost(ctx.db, postId);
  if (!canEdit(post.status)) throw new StoreError(409, 'Para editar, mova o post de volta para Rascunho.');
  if ((await imageIds(ctx.db, postId)).size >= MAX_IMAGES_PER_POST) {
    throw new StoreError(422, `Cada post aceita até ${MAX_IMAGES_PER_POST} imagens.`);
  }
  const id = crypto.randomUUID();
  await ctx.db.batch([
    ctx.db
      .prepare(
        `INSERT INTO images (id, post_id, width, height, data_base64, created_at, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, postId, image.width, image.height, image.base64, ctx.now.toISOString(), ctx.actor),
    audit(ctx, 'image.add', postId, { imageId: id }),
  ]);
  return id;
}

export async function getImage(db: D1Database, id: string): Promise<string> {
  const row = await db
    .prepare('SELECT data_base64 FROM images WHERE id = ?')
    .bind(id)
    .first<{ data_base64: string }>();
  if (row === null) throw new StoreError(404, 'Imagem não encontrada.');
  return row.data_base64;
}

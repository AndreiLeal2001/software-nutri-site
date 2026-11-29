import { POST_CATEGORIES, type PostCategory } from '../content/post-schema.ts';

interface PostLike {
  id: string;
  data: { status: string; publishedAt: Date; category: PostCategory };
}

/** Only `published` posts are listed or built. Newest first; ties broken by id for stable output. */
export function selectPublished<T extends PostLike>(entries: readonly T[]): T[] {
  return entries
    .filter((e) => e.data.status === 'published')
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime() || a.id.localeCompare(b.id));
}

/** Categories that have at least one post, in the closed-list order. */
export function categoriesInUse<T extends PostLike>(posts: readonly T[]): PostCategory[] {
  const used = new Set(posts.map((p) => p.data.category));
  return POST_CATEGORIES.filter((c) => used.has(c));
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC', // front matter dates are calendar dates; avoid off-by-one in negative offsets
});

export const formatDate = (d: Date): string => dateFormatter.format(d);

/** Machine-readable date for <time datetime>. */
export const isoDate = (d: Date): string => d.toISOString().slice(0, 10);

import { describe, expect, it } from 'vitest';
import { categoriesInUse, formatDate, isoDate, selectPublished } from '../src/lib/posts.ts';

const post = (id: string, status: string, date: string) => ({
  id,
  data: { status, publishedAt: new Date(`${date}T00:00:00Z`), category: 'geral' as const },
});

describe('selectPublished', () => {
  it('keeps only published posts, newest first, stable on ties', () => {
    const out = selectPublished([
      post('b', 'published', '2026-01-01'),
      post('draft', 'draft', '2026-05-01'),
      post('rev', 'review', '2026-05-01'),
      post('arch', 'archived', '2026-05-01'),
      post('c', 'published', '2026-03-01'),
      post('a', 'published', '2026-01-01'),
    ]);
    expect(out.map((p) => p.id)).toEqual(['c', 'a', 'b']);
  });

  it('does not mutate the input', () => {
    const input = [post('a', 'published', '2026-01-01'), post('b', 'published', '2026-02-01')];
    selectPublished(input);
    expect(input.map((p) => p.id)).toEqual(['a', 'b']);
  });
});

describe('categoriesInUse', () => {
  it('lists only categories with posts', () => {
    expect(categoriesInUse([])).toEqual([]);
    expect(categoriesInUse([post('a', 'published', '2026-01-01')])).toEqual(['geral']);
  });
});

describe('dates', () => {
  it('formats calendar dates in pt-BR without timezone shift', () => {
    const d = new Date('2026-03-01T00:00:00Z');
    expect(formatDate(d)).toBe('1 de março de 2026');
    expect(isoDate(d)).toBe('2026-03-01');
  });
});

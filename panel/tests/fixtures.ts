import type { Post } from '../src/lib/post.ts';
import type { Context } from '../src/lib/store.ts';

export const TODAY = '2026-12-22';
export const AUTHOR = { name: 'Autora Fictícia', crn: 'CRN-0 00000' };
export const IMAGE_ID = '11111111-1111-4111-8111-111111111111';

/** A post with nothing pending. Synthetic content only. */
export const readyPost = (over: Partial<Post> = {}): Post => ({
  id: '22222222-2222-4222-8222-222222222222',
  slug: null,
  status: 'review',
  version: 1,
  title: 'Título sintético de teste',
  summary: 'Resumo sintético.',
  category: 'geral',
  coverImageId: IMAGE_ID,
  coverAlt: 'Retângulo verde',
  body: '## Seção\n\nTexto com [link](https://example.org/).',
  references: [{ citation: 'Referência fictícia, 2026.', url: 'https://example.org/a' }],
  nextReviewOn: '2027-06-01',
  firstApprovedOn: null,
  liveRevisionId: null,
  updatedAt: '',
  updatedBy: '',
  ...over,
});

export const contextFor = (db: D1Database): Context => ({
  db,
  actor: 'teste@example.org',
  now: new Date('2026-12-22T15:00:00Z'),
  today: TODAY,
});

/** Minimal JPEG structure: SOI, optional extra segments, SOF0 with the size, SOS, EOI. */
export function jpeg(width = 800, height = 600, extra: number[] = []): Uint8Array {
  const sof = [0xff, 0xc0, 0, 11, 8, height >> 8, height & 255, width >> 8, width & 255, 1, 1, 0x11, 0];
  return new Uint8Array([0xff, 0xd8, ...extra, ...sof, 0xff, 0xda, 0, 2, 0, 0xff, 0xd9]);
}

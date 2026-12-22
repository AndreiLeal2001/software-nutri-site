import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { stringify } from 'yaml';
import { describe, expect, it } from 'vitest';
import { checkContentDir } from '../../site/scripts/content-gate.ts';
import { isIsoDate, todayInSaoPaulo } from '../src/lib/dates.ts';
import { cleanJpeg, MAX_IMAGE_BYTES } from '../src/lib/jpeg.ts';
import { renderPreview } from '../src/lib/preview.ts';
import { slugify, uniqueSlug } from '../src/lib/slug.ts';
import { imagePath, pendingItems, toFrontMatter } from '../src/lib/validation.ts';
import { canMove, type Status } from '../src/lib/workflow.ts';
import { AUTHOR, IMAGE_ID, jpeg, readyPost, TODAY } from './fixtures.ts';

const images = new Set([IMAGE_ID]);
const fields = (over: Parameters<typeof readyPost>[0], author = AUTHOR) =>
  pendingItems(readyPost(over), author, images, TODAY).map((p) => p.field);

describe('dates', () => {
  it('uses the São Paulo calendar day, not UTC', () => {
    expect(todayInSaoPaulo(new Date('2026-12-23T01:30:00Z'))).toBe('2026-12-22');
  });
  it('rejects dates that do not exist', () => {
    expect(isIsoDate('2026-02-28')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('28/02/2026')).toBe(false);
  });
});

describe('slug', () => {
  it('produces kebab-case ASCII', () => {
    expect(slugify('  Fibras: o que são? Ação & reação ')).toBe('fibras-o-que-sao-acao-reacao');
    expect(slugify('???')).toBe('post');
    expect(slugify('a'.repeat(79) + ' b')).toBe('a'.repeat(79));
  });
  it('avoids taken slugs', () => {
    expect(uniqueSlug('a', new Set(['a', 'a-2']))).toBe('a-3');
  });
});

describe('workflow', () => {
  it('allows only the transitions in ADR-003', () => {
    const all: Status[] = ['draft', 'review', 'published', 'archived'];
    const allowed = all.flatMap((a) => all.filter((b) => canMove(a, b)).map((b) => `${a}>${b}`));
    expect(allowed).toEqual([
      'draft>review',
      'review>draft',
      'review>published',
      'published>draft',
      'published>archived',
      'archived>draft',
    ]);
  });
});

describe('cleanJpeg', () => {
  it('keeps a clean image byte for byte', () => {
    expect(cleanJpeg(jpeg(800, 600))).toEqual({ ok: true, width: 800, height: 600, bytes: jpeg(800, 600) });
  });
  it.each([
    ['EXIF', 0xe1],
    ['APP3', 0xe3],
    ['IPTC', 0xed],
    ['comment', 0xfe],
  ])('drops %s segments before the scan', (_name, marker) => {
    const result = cleanJpeg(jpeg(10, 10, [0xff, marker, 0, 4, 1, 2]));
    expect(result).toMatchObject({ ok: true, bytes: jpeg(10, 10) });
  });
  it('drops metadata between scans and anything after the end', () => {
    const clean = jpeg(10, 10);
    const exif = [0xff, 0xe1, 0, 4, 1, 2];
    const dirty = new Uint8Array([...clean.slice(0, -2), ...exif, ...clean.slice(-2), ...exif, 9, 9]);
    expect(cleanJpeg(dirty)).toMatchObject({ ok: true, bytes: clean });
  });
  it('keeps stuffed and restart bytes inside the compressed data', () => {
    const clean = jpeg(10, 10);
    const data = new Uint8Array([...clean.slice(0, -2), 0xff, 0, 7, 0xff, 0xd0, 8, ...clean.slice(-2)]);
    expect(cleanJpeg(data)).toMatchObject({ ok: true, bytes: data });
  });
  it('rejects other formats, truncated, oversized and absurd files', () => {
    expect(cleanJpeg(new TextEncoder().encode('<svg onload="x"/>')).ok).toBe(false);
    expect(cleanJpeg(new Uint8Array()).ok).toBe(false);
    expect(cleanJpeg(jpeg().slice(0, 9)).ok).toBe(false);
    expect(cleanJpeg(new Uint8Array(MAX_IMAGE_BYTES + 1)).ok).toBe(false);
    expect(cleanJpeg(jpeg(9000, 10)).ok).toBe(false);
  });
});

describe('renderPreview', () => {
  it('drops raw HTML, unsafe links and images from elsewhere', () => {
    const html = renderPreview(
      '<script>alert(1)</script>\n\n[x](javascript:alert(1))\n\n![a](https://evil.example/p.png)',
    );
    expect(html).not.toMatch(/script|evil/);
  });
  it('renders tables like the site does', () => {
    expect(renderPreview('| a | b |\n| - | - |\n| 1 | 2 |')).toContain('<table>');
  });
  it('shows images uploaded through the panel', () => {
    expect(renderPreview(`![a](${imagePath(IMAGE_ID)})`)).toContain(`src="/api/images/${IMAGE_ID}"`);
  });
});

describe('pendingItems', () => {
  it('has nothing to say about a complete post', () => {
    expect(pendingItems(readyPost(), AUTHOR, images, TODAY)).toEqual([]);
  });
  it.each([
    ['title', { title: 'x'.repeat(71) }],
    ['summary', { summary: '' }],
    ['cover', { coverImageId: null }],
    ['cover', { coverAlt: ' ' }],
    ['body', { body: '  ' }],
    ['body', { body: 'a <b>x</b>' }],
    ['body', { body: '[x](javascript:alert(1))' }],
    ['body', { body: '![x](https://evil.example/a.png)' }],
    ['body', { body: `![ ](${imagePath(IMAGE_ID)})` }],
    ['body', { body: '[x](www.example.org)' }],
    ['body', { body: '[x](https://)' }],
    ['body', { body: 'Fale com alguem@example.org' }],
    ['references', { references: [] }],
    ['references', { references: [{ citation: '', url: '' }] }],
    ['references', { references: [{ citation: 'a', url: 'http://example.org' }] }],
    ['nextReviewOn', { nextReviewOn: null }],
    ['nextReviewOn', { nextReviewOn: TODAY }],
  ] as const)('reports %s', (field, over) => {
    expect(fields(over as Parameters<typeof readyPost>[0])).toEqual([field]);
  });
  it('requires the byline once, even with both fields missing', () => {
    expect(fields({}, { name: '', crn: '' })).toEqual(['author']);
  });
  it('reports the review date even when other fields are missing too', () => {
    expect(fields({ title: '', nextReviewOn: null })).toEqual(['title', 'nextReviewOn']);
  });
});

it('accepts in the panel exactly what the site gate accepts', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'content-'));
  mkdirSync(path.join(root, 'posts'));
  mkdirSync(path.join(root, 'images'));
  writeFileSync(path.join(root, 'images', `${IMAGE_ID}.jpg`), jpeg());
  const post = readyPost({ body: `Texto\n\n![foto](${imagePath(IMAGE_ID)})` });
  expect(pendingItems(post, AUTHOR, images, TODAY)).toEqual([]);
  const md = `---\n${stringify(toFrontMatter(post, AUTHOR, TODAY))}---\n\n${post.body}\n`;
  writeFileSync(path.join(root, 'posts', `${slugify(post.title)}.md`), md);
  expect(checkContentDir(root)).toEqual([]);
});

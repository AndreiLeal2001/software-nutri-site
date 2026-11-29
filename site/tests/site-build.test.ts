import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parse, type HTMLElement } from 'node-html-parser';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkContentDir } from '../scripts/content-gate.ts';

const SITE_ROOT = path.resolve(import.meta.dirname, '..');
const FIXTURES = path.join(SITE_ROOT, 'tests/fixtures/content');
let outDir: string;
const pages = new Map<string, HTMLElement>(); // route -> parsed HTML

function listHtml(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.html'));
}

function toRoute(file: string): string {
  const unix = file.split(path.sep).join('/');
  if (unix === 'index.html') return '/';
  if (unix.endsWith('/index.html')) return `/${unix.slice(0, -'index.html'.length)}`;
  return `/${unix}`;
}

function page(route: string): HTMLElement {
  const html = pages.get(route);
  if (!html) throw new Error(`route not built: ${route}`);
  return html;
}

beforeAll(() => {
  outDir = mkdtempSync(path.join(tmpdir(), 'site-build-'));
  execFileSync('npx', ['astro', 'build', '--force', '--outDir', outDir], {
    cwd: SITE_ROOT,
    env: { ...process.env, CONTENT_DIR: FIXTURES, ASTRO_TELEMETRY_DISABLED: '1' },
    stdio: 'pipe',
  });
  for (const file of listHtml(outDir)) {
    pages.set(toRoute(file), parse(readFileSync(path.join(outDir, file), 'utf8')));
  }
}, 180_000);

afterAll(() => rmSync(outDir, { recursive: true, force: true }));

const PUBLISHED = ['publicado-recente', 'publicado-antigo', 'publicado-terceiro', 'publicado-quarto'];
const HIDDEN = ['rascunho', 'em-revisao', 'arquivado'];

describe('fixtures', () => {
  it('pass the content gate', () => {
    expect(checkContentDir(FIXTURES)).toEqual([]);
  });
});

describe('routes', () => {
  it('builds the expected pages only', () => {
    expect([...pages.keys()].sort()).toEqual(
      [
        '/',
        '/404.html',
        '/blog/',
        '/blog/categorias/geral/',
        '/sobre/',
        ...PUBLISHED.map((s) => `/blog/${s}/`),
      ].sort(),
    );
  });

  it.each(HIDDEN)('does not build or list non-published post %s', (slug) => {
    expect(pages.has(`/blog/${slug}/`)).toBe(false);
    for (const html of pages.values()) expect(html.toString()).not.toContain(`/blog/${slug}/`);
  });
});

describe('home and listings', () => {
  it('home shows the 3 most recent published posts', () => {
    const links = page('/')
      .querySelectorAll('article.post-card h3 a')
      .map((a) => a.getAttribute('href'));
    expect(links).toEqual([
      '/blog/publicado-recente/',
      '/blog/publicado-antigo/',
      '/blog/publicado-terceiro/',
    ]);
  });

  it('blog lists all published posts newest first', () => {
    const links = page('/blog/')
      .querySelectorAll('article.post-card h2 a')
      .map((a) => a.getAttribute('href'));
    expect(links).toEqual(PUBLISHED.map((s) => `/blog/${s}/`));
  });
});

describe('post page (SITE-03, SITE-07)', () => {
  it.each(PUBLISHED)('%s shows author, CRN, dates, references and disclaimer', (slug) => {
    const html = page(`/blog/${slug}/`);
    const text = html.textContent;
    expect(text).toContain('Autora Fictícia');
    expect(text).toContain('CRN-0 00000');
    expect(html.querySelectorAll('time[datetime]').length).toBeGreaterThanOrEqual(2);
    expect(html.querySelectorAll('.references li')).toHaveLength(2);
    expect(html.querySelector('a[href="https://example.org/referencia-a"]')?.getAttribute('rel')).toBe(
      'noopener noreferrer',
    );
    expect(html.querySelectorAll('aside.disclaimer').length).toBeGreaterThanOrEqual(1);
  });

  it('formats dates in pt-BR with correct spacing', () => {
    const text = page('/blog/publicado-recente/')
      .querySelector('.dates')
      ?.textContent.replace(/\s+/g, ' ')
      .trim();
    expect(text).toBe('Publicado em 1 de março de 2026. Revisado em 1 de março de 2026.');
  });

  it('separates date and category in post cards', () => {
    const meta = page('/blog/').querySelector('.post-card .meta');
    expect(meta?.querySelector('time')?.textContent).toBe('1 de março de 2026');
    expect(meta?.querySelector('a.category')?.textContent.trim()).toBe('Geral');
    // Text must stay separated for screen readers and copy/paste, not only visually.
    expect(meta?.textContent.replace(/\s+/g, ' ').trim()).toBe('1 de março de 2026 Geral');
  });
});

describe('every page', () => {
  it('has lang, a unique title, one h1, a description and the disclaimer', () => {
    const titles = new Set<string>();
    for (const [route, html] of pages) {
      expect(html.querySelector('html')?.getAttribute('lang'), route).toBe('pt-BR');
      expect(html.querySelectorAll('h1'), route).toHaveLength(1);
      expect(html.querySelector('meta[name="description"]')?.getAttribute('content'), route).toBeTruthy();
      expect(html.querySelector('footer aside.disclaimer'), route).not.toBeNull();
      const title = html.querySelector('title')?.textContent ?? '';
      expect(title, route).not.toBe('');
      expect(titles.has(title), `duplicate title on ${route}`).toBe(false);
      titles.add(title);
    }
  });

  it('ships no JavaScript and loads no external resources', () => {
    for (const [route, html] of pages) {
      expect(html.querySelectorAll('script'), route).toHaveLength(0);
      for (const el of html.querySelectorAll('[src], link[href]')) {
        const ref = el.getAttribute('src') ?? el.getAttribute('href') ?? '';
        expect(ref, `${route}: external resource ${ref}`).not.toMatch(/^(https?:)?\/\//);
      }
    }
  });

  it('gives every image a non-empty alt', () => {
    for (const [route, html] of pages) {
      for (const img of html.querySelectorAll('img')) {
        expect(img.getAttribute('alt')?.trim(), `${route}: ${img.toString()}`).toBeTruthy();
      }
    }
  });

  it('has no broken internal links or asset references', () => {
    for (const [route, html] of pages) {
      for (const el of html.querySelectorAll('a[href], img[src], link[href]')) {
        const ref = el.getAttribute('href') ?? el.getAttribute('src') ?? '';
        if (!ref.startsWith('/') || ref.startsWith('//')) continue;
        const clean = decodeURI(ref.split(/[?#]/)[0] ?? '');
        const target = clean.endsWith('/')
          ? path.join(outDir, clean, 'index.html')
          : path.join(outDir, clean);
        expect(existsSync(target), `${route}: broken link ${ref}`).toBe(true);
      }
    }
  });

  it('has a skip link to main content', () => {
    for (const [route, html] of pages) {
      expect(html.querySelector('a.skip-link')?.getAttribute('href'), route).toBe('#conteudo');
      expect(html.querySelector('main#conteudo'), route).not.toBeNull();
    }
  });
});

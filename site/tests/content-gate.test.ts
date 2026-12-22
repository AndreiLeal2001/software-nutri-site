import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkContentDir, urlScheme } from '../scripts/content-gate.ts';

// 1x1 transparent PNG; synthetic data only.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

const FRONT = {
  title: 'Titulo de teste',
  summary: 'Resumo sintetico para teste.',
  category: 'geral',
  cover: { src: '../images/capa.png', alt: 'Imagem sintetica' },
  author: { name: 'Autora Ficticia', crn: 'CRN-0 00000' },
  status: 'draft',
  publishedAt: '2026-01-10',
  reviewedAt: '2026-01-10',
  nextReviewAt: '2026-07-10',
  references: [{ citation: 'Referencia ficticia, 2026.', url: 'https://example.org/ref' }],
};

let root: string;

function toYaml(obj: unknown): string {
  return JSON.stringify(obj, null, 2); // JSON is valid YAML
}

function writePost(name: string, front: Record<string, unknown> = FRONT, body = 'Texto.\n'): void {
  writeFileSync(path.join(root, 'posts', name), `---\n${toYaml(front)}\n---\n${body}`);
}

function messages(): string[] {
  return checkContentDir(root).map((i) => `${i.file}: ${i.message}`);
}

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'content-gate-'));
  mkdirSync(path.join(root, 'posts'));
  mkdirSync(path.join(root, 'images'));
  writeFileSync(path.join(root, 'images', 'capa.png'), PNG);
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('content gate', () => {
  it('accepts a valid post', () => {
    writePost(
      'post-valido.md',
      FRONT,
      '## Titulo\n\n[link](https://example.org) e ![alt](../images/capa.png)\n',
    );
    expect(messages()).toEqual([]);
  });

  it('rejects raw HTML in the body', () => {
    writePost('com-html.md', FRONT, 'Texto <script>alert(1)</script>\n\n<div>bloco</div>\n');
    expect(messages().join('\n')).toMatch(/raw HTML is not allowed/);
  });

  it.each(['javascript:alert(1)', 'JAVA\tSCRIPT:alert(1)', 'data:text/html,x', '//evil.example'])(
    'rejects unsafe link %j',
    (url) => {
      writePost('link-ruim.md', FRONT, `[clique](<${url}>)\n`);
      expect(messages().join('\n')).toMatch(/not allowed/);
    },
  );

  it('rejects incomplete links, bare e-mails and images without a description', () => {
    writePost(
      'post.md',
      FRONT,
      '[a](www.example.org)\n\n[b](https://)\n\nx@example.org\n\n![](../images/capa.png)\n\n[ok](/blog/x/)\n',
    );
    const found = messages().join('\n');
    expect(found).toContain('"www.example.org" needs a full address');
    expect(found).toContain('"https://" needs a full address');
    expect(found).toContain('link scheme "mailto:" is not allowed');
    expect(found).toContain('images need a description');
    expect(messages()).toHaveLength(4);
  });

  it('rejects unsafe reference-style link definitions', () => {
    writePost('def-ruim.md', FRONT, '[clique][x]\n\n[x]: javascript:alert(1)\n');
    expect(messages().join('\n')).toMatch(/link scheme "javascript:"/);
  });

  it('requires a non-empty references list', () => {
    writePost('sem-ref.md', { ...FRONT, references: [] });
    expect(messages().join('\n')).toMatch(/front matter references/);
  });

  it('requires https reference URLs', () => {
    writePost('ref-http.md', { ...FRONT, references: [{ citation: 'x', url: 'http://example.org' }] });
    expect(messages().join('\n')).toMatch(/references\.0\.url/);
  });

  it('rejects reviewedAt before publishedAt', () => {
    writePost('datas.md', { ...FRONT, publishedAt: '2026-02-01', reviewedAt: '2026-01-01' });
    expect(messages().join('\n')).toMatch(/reviewedAt must be on or after publishedAt/);
  });

  it('rejects nextReviewAt not after reviewedAt', () => {
    writePost('proxima.md', { ...FRONT, nextReviewAt: '2026-01-10' });
    expect(messages().join('\n')).toMatch(/nextReviewAt must be after reviewedAt/);
  });

  it('requires cover alt text', () => {
    writePost('sem-alt.md', { ...FRONT, cover: { src: '../images/capa.png', alt: '  ' } });
    expect(messages().join('\n')).toMatch(/cover\.alt/);
  });

  it('requires author CRN', () => {
    writePost('sem-crn.md', { ...FRONT, author: { name: 'Autora Ficticia' } });
    expect(messages().join('\n')).toMatch(/author\.crn/);
  });

  it('enforces title and summary length', () => {
    writePost('longo.md', { ...FRONT, title: 'x'.repeat(71), summary: 'y'.repeat(161) });
    const out = messages().join('\n');
    expect(out).toMatch(/front matter title/);
    expect(out).toMatch(/front matter summary/);
  });

  it('rejects categories outside the closed list and unknown fields', () => {
    writePost('categoria.md', { ...FRONT, category: 'outra', extra: true });
    const out = messages().join('\n');
    expect(out).toMatch(/front matter category/);
    expect(out).toMatch(/extra/);
  });

  it('rejects invalid slugs and non-.md files', () => {
    writePost('Nome Invalido.md');
    writeFileSync(path.join(root, 'posts', 'post.mdx'), '# x');
    const out = messages().join('\n');
    expect(out).toMatch(/kebab-case/);
    expect(out).toMatch(/only \.md files/);
  });

  it.each([
    ['https://example.org/x.png', /local file/],
    ['/abs/x.png', /relative/],
    ['../../fora.png', /under content/],
    ['../images/nao-existe.png', /not found/],
    ['../images/capa.svg', /type not allowed/],
  ])('rejects bad image %j', (src, pattern) => {
    writePost('imagem.md', FRONT, `![alt](${src})\n`);
    expect(messages().join('\n')).toMatch(pattern);
  });

  it('rejects missing front matter', () => {
    writeFileSync(path.join(root, 'posts', 'sem-front.md'), '# Sem front matter\n');
    expect(messages().join('\n')).toMatch(/missing YAML front matter/);
  });
});

describe('urlScheme', () => {
  it.each([
    ['https://a.b', 'https'],
    ['./rel', ''],
    ['#ancora', ''],
    [' JavaScript:x', 'javascript'],
    ['//host', '//'],
  ])('%j -> %j', (url, scheme) => expect(urlScheme(url)).toBe(scheme));
});

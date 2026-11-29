import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Nodes, Root } from 'mdast';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { parse as parseYaml } from 'yaml';
import { z } from 'astro/zod';
import { createPostSchema } from '../src/content/post-schema.ts';

export interface ContentIssue {
  file: string;
  message: string;
}

const SLUG_FILE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
const ALLOWED_LINK_SCHEMES = new Set(['http', 'https']);
const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

const gateSchema = createPostSchema(z.string().trim().min(1));

/** Returns the lowercase scheme, `''` for relative URLs, or `'//'` for protocol-relative ones. */
export function urlScheme(rawUrl: string): string {
  // Browsers ignore ASCII whitespace/control chars inside schemes ("java\tscript:").
  const url = [...rawUrl]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code > 0x20 && code !== 0x7f;
    })
    .join('')
    .toLowerCase();
  if (url.startsWith('//') || url.startsWith('\\\\')) return '//';
  const match = /^([a-z][a-z0-9+.-]*):/.exec(url);
  return match?.[1] ?? '';
}

function walk(node: Nodes, visit: (n: Nodes) => void): void {
  visit(node);
  if ('children' in node) for (const child of node.children) walk(child, visit);
}

function isInside(parent: string, child: string): boolean {
  const rel = path.relative(parent, child);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/** Checks a local image reference: relative, inside contentRoot, allowed extension, existing file. */
function checkImage(src: string, postDir: string, contentRoot: string): string | null {
  if (urlScheme(src) !== '') return `image must be a local file, got "${src}"`;
  if (src.startsWith('/')) return `image path must be relative, got "${src}"`;
  const resolved = path.resolve(postDir, decodeURI(src));
  if (!isInside(contentRoot, resolved)) return `image must live under content/, got "${src}"`;
  if (!IMAGE_EXT.has(path.extname(resolved).toLowerCase())) {
    return `image type not allowed (jpg, jpeg, png, webp, avif), got "${src}"`;
  }
  if (!existsSync(resolved) || !statSync(resolved).isFile()) return `image not found: "${src}"`;
  return null;
}

export function checkPost(filePath: string, source: string, contentRoot: string): ContentIssue[] {
  const file = path.relative(contentRoot, filePath);
  const issues: ContentIssue[] = [];
  const add = (message: string) => issues.push({ file, message });

  if (!SLUG_FILE.test(path.basename(filePath))) {
    add('file name must be a kebab-case ASCII slug ending in .md');
  }

  const fm = FRONT_MATTER.exec(source);
  if (!fm) {
    add('missing YAML front matter block');
    return issues;
  }
  const [, yamlText = '', body = ''] = fm;

  let data: unknown;
  try {
    data = parseYaml(yamlText);
  } catch (err) {
    add(`invalid YAML front matter: ${err instanceof Error ? err.message : String(err)}`);
    return issues;
  }

  const parsed = gateSchema.safeParse(data);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      add(`front matter ${issue.path.join('.') || '(root)'}: ${issue.message}`);
    }
  } else {
    const err = checkImage(parsed.data.cover.src, path.dirname(filePath), contentRoot);
    if (err) add(`cover.src: ${err}`);
  }

  const tree = unified().use(remarkParse).parse(body) as Root;
  walk(tree, (node) => {
    const line = node.position?.start.line;
    const at = line === undefined ? '' : ` (body line ${line})`;
    switch (node.type) {
      case 'html':
        add(`raw HTML is not allowed${at}`);
        break;
      case 'link':
      case 'definition': {
        const scheme = urlScheme(node.url);
        if (scheme === '//') add(`protocol-relative links are not allowed${at}`);
        else if (scheme !== '' && !ALLOWED_LINK_SCHEMES.has(scheme)) {
          add(`link scheme "${scheme}:" is not allowed${at}`);
        }
        break;
      }
      case 'image': {
        const err = checkImage(node.url, path.dirname(filePath), contentRoot);
        if (err) add(`${err}${at}`);
        break;
      }
      case 'imageReference':
        add(`reference-style images are not allowed; use ![alt](path)${at}`);
        break;
      default:
        break;
    }
  });

  return issues;
}

export function checkContentDir(contentRoot: string): ContentIssue[] {
  const root = path.resolve(contentRoot);
  const postsDir = path.join(root, 'posts');
  if (!existsSync(postsDir)) return [{ file: 'posts', message: 'content/posts directory not found' }];

  const issues: ContentIssue[] = [];
  for (const entry of readdirSync(postsDir, { withFileTypes: true })) {
    if (entry.name === '.gitkeep') continue;
    const full = path.join(postsDir, entry.name);
    if (!entry.isFile() || path.extname(entry.name) !== '.md') {
      issues.push({
        file: path.relative(root, full),
        message: 'only .md files are allowed in posts/ (no MDX, HTML or folders)',
      });
      continue;
    }
    issues.push(...checkPost(full, readFileSync(full, 'utf8'), root));
  }
  return issues;
}

function main(): void {
  const contentRoot = path.resolve(process.argv[2] ?? '../content');
  const issues = checkContentDir(contentRoot);
  for (const { file, message } of issues) console.error(`content/${file}: ${message}`);
  if (issues.length > 0) {
    console.error(`\nContent gate failed: ${issues.length} issue(s).`);
    process.exitCode = 1;
    return;
  }
  console.log('Content gate passed.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

import type { Nodes, Root } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

/** Markdown body rules shared by the CI content gate and the panel. No file system access here. */

const ALLOWED_LINK_SCHEMES = new Set(['http', 'https']);

export type BodyIssue =
  | { code: 'html'; line?: number }
  | { code: 'protocol-relative-link'; line?: number }
  | { code: 'link-scheme'; scheme: string; line?: number }
  | { code: 'link-invalid'; url: string; line?: number }
  | { code: 'image-reference'; line?: number }
  | { code: 'image-alt'; line?: number }
  | { code: 'image'; message: string; line?: number };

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

/** Absolute links need a real host; relative ones must be a site path ("/blog/x/") or an anchor. */
function isValidLink(url: string, scheme: string): boolean {
  if (scheme === '') return url.startsWith('/') || url.startsWith('#');
  try {
    return new URL(url).hostname.includes('.');
  } catch {
    return false;
  }
}

function walk(node: Nodes, visit: (n: Nodes) => void): void {
  visit(node);
  if ('children' in node) for (const child of node.children) walk(child, visit);
}

/** `checkImage` returns an error message, or null when the image is acceptable. */
export function checkBody(body: string, checkImage: (src: string) => string | null): BodyIssue[] {
  const issues: BodyIssue[] = [];
  // GFM is on because the site renders with it: bare e-mails and URLs become links there too.
  const tree = unified().use(remarkParse).use(remarkGfm).parse(body) as Root;
  walk(tree, (node) => {
    const line = node.position?.start.line;
    const at = line === undefined ? {} : { line };
    switch (node.type) {
      case 'html':
        issues.push({ code: 'html', ...at });
        break;
      case 'link':
      case 'definition': {
        const scheme = urlScheme(node.url);
        if (scheme === '//') issues.push({ code: 'protocol-relative-link', ...at });
        else if (scheme !== '' && !ALLOWED_LINK_SCHEMES.has(scheme)) {
          issues.push({ code: 'link-scheme', scheme, ...at });
        } else if (!isValidLink(node.url, scheme)) {
          issues.push({ code: 'link-invalid', url: node.url, ...at });
        }
        break;
      }
      case 'image': {
        const message = checkImage(node.url);
        if (message !== null) issues.push({ code: 'image', message, ...at });
        if ((node.alt ?? '').trim() === '') issues.push({ code: 'image-alt', ...at });
        break;
      }
      case 'imageReference':
        issues.push({ code: 'image-reference', ...at });
        break;
      default:
        break;
    }
  });
  return issues;
}

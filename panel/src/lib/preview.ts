import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { imageIdFromPath } from './validation.ts';

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize)
  .use(rehypeStringify);

/**
 * Same Markdown dialect (GFM) and sanitizer as the public site: raw HTML is dropped and unsafe URLs are removed. Only images
 * uploaded through the panel are shown; every other source is blanked.
 */
export function renderPreview(markdown: string): string {
  return String(processor.processSync(markdown)).replace(/<img src="([^"]*)"/g, (_match, src: string) => {
    const id = imageIdFromPath(src);
    return id === null ? '<img src=""' : `<img src="/api/images/${id}"`;
  });
}

// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import rehypeSanitize from 'rehype-sanitize';

export default defineConfig({
  output: 'static',
  markdown: {
    // Defense in depth: the CI content gate already rejects raw HTML; rehype-sanitize
    // drops anything that slips through (it runs before Astro's rehype-raw step).
    syntaxHighlight: false,
    processor: unified({ rehypePlugins: [rehypeSanitize] }),
  },
});

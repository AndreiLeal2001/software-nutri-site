import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { createPostSchema } from './content/post-schema';

const posts = defineCollection({
  // Content lives outside the Astro project so the S4 panel can be scoped to content/ only.
  // CONTENT_DIR lets tests build against synthetic fixtures; defaults to the real content.
  loader: glob({ pattern: '*.md', base: `${process.env['CONTENT_DIR'] ?? '../content'}/posts` }),
  schema: ({ image }) => createPostSchema(image()),
});

export const collections = { posts };

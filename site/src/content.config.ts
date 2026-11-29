import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { createPostSchema } from './content/post-schema';

const posts = defineCollection({
  // Content lives outside the Astro project so the S4 panel can be scoped to content/ only.
  loader: glob({ pattern: '*.md', base: '../content/posts' }),
  schema: ({ image }) => createPostSchema(image()),
});

export const collections = { posts };

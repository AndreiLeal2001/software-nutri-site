import { z } from 'astro/zod';

/**
 * Single source of truth for blog post front matter.
 * Used by the Astro content collection, the CI content gate and (S4) the panel.
 */

// Closed list, editorial decision of the nutritionist (pending). Provisional value only.
export const POST_CATEGORIES = ['geral'] as const;
export type PostCategory = (typeof POST_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<PostCategory, string> = {
  geral: 'Geral',
};

export const POST_STATUSES = ['draft', 'review', 'published', 'archived'] as const;

export const TITLE_MAX = 70;
export const SUMMARY_MAX = 160;

const nonEmpty = (max: number) => z.string().trim().min(1).max(max);

const reference = z.object({
  citation: nonEmpty(500),
  url: z.url({ protocol: /^https$/ }).optional(),
});

/**
 * Builds the post schema. `coverSrc` differs per consumer: Astro passes its
 * `image()` helper (resolves and optimizes the file); the CI gate passes a
 * plain string and checks the file itself.
 */
export function createPostSchema<T extends z.ZodType>(coverSrc: T) {
  return z
    .object({
      title: nonEmpty(TITLE_MAX),
      summary: nonEmpty(SUMMARY_MAX),
      category: z.enum(POST_CATEGORIES),
      cover: z.object({ src: coverSrc, alt: nonEmpty(200) }),
      author: z.object({
        name: nonEmpty(120),
        // CRN format not verified yet (pending); keep permissive.
        crn: nonEmpty(30),
      }),
      status: z.enum(POST_STATUSES),
      publishedAt: z.coerce.date(),
      reviewedAt: z.coerce.date(),
      nextReviewAt: z.coerce.date(),
      references: z.array(reference).min(1),
    })
    .strict()
    .superRefine((post, ctx) => {
      if (post.reviewedAt < post.publishedAt) {
        ctx.addIssue({
          code: 'custom',
          path: ['reviewedAt'],
          message: 'reviewedAt must be on or after publishedAt',
        });
      }
      if (post.nextReviewAt <= post.reviewedAt) {
        ctx.addIssue({
          code: 'custom',
          path: ['nextReviewAt'],
          message: 'nextReviewAt must be after reviewedAt',
        });
      }
    });
}

import { z } from 'astro/zod';
import { POST_CATEGORIES } from '../../../site/src/content/post-schema.ts';
import { isIsoDate } from './dates.ts';
import type { Status } from './workflow.ts';

export interface Reference {
  citation: string;
  url: string;
}

export interface Post {
  id: string;
  slug: string | null;
  status: Status;
  version: number;
  title: string;
  summary: string;
  category: string;
  coverImageId: string | null;
  coverAlt: string;
  body: string;
  references: Reference[];
  nextReviewOn: string | null;
  firstApprovedOn: string | null;
  liveRevisionId: string | null;
  updatedAt: string;
  updatedBy: string;
}

export interface Author {
  name: string;
  crn: string;
}

// Drafts are saved even when incomplete, so these limits are only sanity caps.
// The editorial limits live in site/src/content/post-schema.ts and apply on approval.
const text = (max: number) => z.string().max(max);

export const postInput = z
  .object({
    version: z.int().positive(),
    title: z.string().trim().min(1).max(200),
    summary: text(600),
    category: z.enum(POST_CATEGORIES),
    coverImageId: z.uuid().nullable(),
    coverAlt: text(400),
    body: text(60_000),
    references: z.array(z.object({ citation: text(1000), url: text(2000) }).strict()).max(50),
    nextReviewOn: z.string().refine(isIsoDate).nullable(),
  })
  .strict();
export type PostInput = z.infer<typeof postInput>;

export const createInput = z.object({ title: z.string().trim().min(1).max(200) }).strict();

export const moveInput = z
  .object({
    version: z.int().positive(),
    to: z.enum(['draft', 'review', 'published', 'archived']),
    confirmed: z.boolean().optional(),
  })
  .strict();

export const versionInput = z.object({ version: z.int().positive() }).strict();

export const authorInput = z
  .object({ name: z.string().trim().min(1).max(120), crn: z.string().trim().min(1).max(30) })
  .strict();

export const previewInput = z.object({ body: text(60_000) }).strict();

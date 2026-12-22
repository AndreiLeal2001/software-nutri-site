import { z } from 'astro/zod';
import { checkBody, type BodyIssue } from '../../../site/src/content/body-rules.ts';
import { createPostSchema, SUMMARY_MAX, TITLE_MAX } from '../../../site/src/content/post-schema.ts';
import type { Author, Post } from './post.ts';

export interface Pending {
  field: 'title' | 'summary' | 'category' | 'cover' | 'body' | 'references' | 'nextReviewOn' | 'author';
  message: string;
}

const schema = createPostSchema(z.string().trim().min(1));

/** Path an image will have in the site repository, relative to content/posts/. */
export const imagePath = (id: string): string => `../images/${id}.jpg`;
const IMAGE_PATH = /^\.\.\/images\/([0-9a-f-]{36})\.jpg$/;
export const imageIdFromPath = (src: string): string | null => IMAGE_PATH.exec(src)?.[1] ?? null;

/** Front matter exactly as the site schema expects it. */
export function toFrontMatter(post: Post, author: Author, today: string) {
  return {
    title: post.title.trim(),
    summary: post.summary.trim(),
    category: post.category,
    cover: { src: post.coverImageId ? imagePath(post.coverImageId) : '', alt: post.coverAlt.trim() },
    author: { name: author.name.trim(), crn: author.crn.trim() },
    status: 'published' as const,
    publishedAt: post.firstApprovedOn ?? today,
    reviewedAt: today,
    nextReviewAt: post.nextReviewOn ?? '',
    references: post.references.map(({ citation, url }) =>
      url.trim() === '' ? { citation: citation.trim() } : { citation: citation.trim(), url: url.trim() },
    ),
  };
}

function describe(path: readonly PropertyKey[], code: string): Pending {
  const tooLong = code === 'too_big';
  const [head, second, third] = path;
  switch (head) {
    case 'title':
      return {
        field: 'title',
        message: tooLong ? `O título passa de ${TITLE_MAX} caracteres.` : 'Escreva o título.',
      };
    case 'summary':
      return {
        field: 'summary',
        message: tooLong ? `O resumo passa de ${SUMMARY_MAX} caracteres.` : 'Escreva o resumo.',
      };
    case 'category':
      return { field: 'category', message: 'Escolha uma categoria.' };
    case 'cover':
      if (second === 'src') return { field: 'cover', message: 'Envie a imagem de capa.' };
      return {
        field: 'cover',
        message: tooLong
          ? 'A descrição da capa passa de 200 caracteres.'
          : 'Descreva a imagem de capa para quem não enxerga.',
      };
    case 'author':
      return { field: 'author', message: 'Preencha nome e CRN em “Dados da autora”.' };
    case 'nextReviewAt':
      return { field: 'nextReviewOn', message: 'Informe uma data futura para a próxima revisão.' };
    case 'references': {
      if (typeof second !== 'number') {
        return { field: 'references', message: 'Inclua pelo menos uma referência.' };
      }
      const n = second + 1;
      if (third === 'url') {
        return {
          field: 'references',
          message: `O link da referência ${n} precisa ser um endereço que comece com https://.`,
        };
      }
      return {
        field: 'references',
        message: tooLong
          ? `A referência ${n} passa de 500 caracteres.`
          : `Escreva a referência ${n} ou remova a linha.`,
      };
    }
    default:
      return { field: 'body', message: `Campo inválido: ${path.map(String).join('.')}.` };
  }
}

function describeBody(issue: BodyIssue): string {
  const where = issue.line === undefined ? '' : ` (linha ${issue.line} do texto)`;
  switch (issue.code) {
    case 'html':
      return `O texto contém código HTML, que não é aceito${where}.`;
    case 'link-scheme':
      if (issue.scheme === 'mailto') return `Endereços de e-mail não são aceitos no texto${where}.`;
      return `Há um link com endereço não aceito; comece com https://${where}.`;
    case 'protocol-relative-link':
    case 'link-invalid':
      return `Há um link incompleto; escreva o endereço inteiro, começando com https://${where}.`;
    case 'image-alt':
      return `Descreva a imagem do texto entre os colchetes, em ![descrição]${where}.`;
    case 'image-reference':
    case 'image':
      return `Há uma imagem que não foi enviada pelo painel${where}.`;
  }
}

/** Everything that still blocks approval, in the author's language. Empty means ready. */
export function pendingItems(
  post: Post,
  author: Author,
  imageIds: ReadonlySet<string>,
  today: string,
): Pending[] {
  const items: Pending[] = [];
  const add = (item: Pending) => {
    if (!items.some((i) => i.message === item.message)) items.push(item);
  };

  const parsed = schema.safeParse(toFrontMatter(post, author, today));
  if (!parsed.success) for (const issue of parsed.error.issues) add(describe(issue.path, issue.code));
  // The schema only compares dates when every other field is valid, so check this one directly too.
  if (post.nextReviewOn === null || post.nextReviewOn <= today) add(describe(['nextReviewAt'], 'custom'));
  if (post.coverImageId !== null && !imageIds.has(post.coverImageId)) {
    add(describe(['cover', 'src'], 'custom'));
  }

  if (post.body.trim() === '') add({ field: 'body', message: 'Escreva o texto do post.' });
  const issues = checkBody(post.body, (src) => {
    const id = imageIdFromPath(src);
    return id !== null && imageIds.has(id) ? null : 'unknown image';
  });
  for (const issue of issues) add({ field: 'body', message: describeBody(issue) });
  return items;
}

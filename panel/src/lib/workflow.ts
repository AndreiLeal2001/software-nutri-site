import { POST_STATUSES } from '../../../site/src/content/post-schema.ts';

export type Status = (typeof POST_STATUSES)[number];

export const COLUMNS: readonly { status: Status; label: string; hint: string }[] = [
  { status: 'draft', label: 'Rascunho', hint: 'Escreva à vontade. Nada aparece no site.' },
  { status: 'review', label: 'Em revisão', hint: 'Confira o texto, as referências e a imagem.' },
  { status: 'published', label: 'Publicado', hint: 'Versões aprovadas por você.' },
  { status: 'archived', label: 'Arquivado', hint: 'Fora do site, mas guardado aqui.' },
];

const TRANSITIONS: Record<Status, readonly Status[]> = {
  draft: ['review'],
  review: ['draft', 'published'],
  published: ['draft', 'archived'],
  archived: ['draft'],
};

export const allowedMoves = (from: Status): readonly Status[] => TRANSITIONS[from];
export const canMove = (from: Status, to: Status): boolean => TRANSITIONS[from].includes(to);
export const canEdit = (status: Status): boolean => status === 'draft' || status === 'review';
export const statusLabel = (status: Status): string =>
  COLUMNS.find((c) => c.status === status)?.label ?? status;

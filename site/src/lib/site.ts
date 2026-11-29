export const SITE_NAME = 'Software Nutri';

// Provisional tagline (site copy, not a clinical claim); confirm with the nutritionist.
export const TAGLINE = 'Nutrição do dia a dia, explicada com referências.';

/** Pending nutritionist copy is marked visibly so it cannot ship unnoticed. */
export const PENDING = (what: string) => `[PENDENTE: ${what}]`;

// SITE-07. Final wording belongs to the nutritionist (docs/03-content-policy.md).
export const DISCLAIMER = `Conteúdo educativo, não substitui consulta individual com nutricionista. ${PENDING('texto final do aviso pela nutricionista')}`;

export const NAV = [
  { href: '/', label: 'Início' },
  { href: '/blog/', label: 'Blog' },
  { href: '/sobre/', label: 'Sobre' },
] as const;

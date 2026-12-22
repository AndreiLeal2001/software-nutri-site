# software-nutri-site

Public blog/site of SOFTWARE NUTRI (educational nutrition content, authored by a licensed nutritionist) plus a small Git-based content panel (later phase).
This repo holds NO clinical system code and NO patient data. The clinical app lives in the `software-nutri` repo.

## Current phase
S1: static site running LOCALLY, waiting for content. S4 panel started early, local only (P0/P1, ADR-003). No domain, no cloud yet. See @docs/05-roadmap.md.

## Language
- Code, identifiers, schemas, commit messages: English.
- Docs and user-facing site copy: pt-BR.

## Stack
- APPROVED (S0): Astro 7 (static output) + TypeScript 6 + plain Markdown (`.md` only, no MDX). Node >= 22.23.4 (see `.nvmrc`).
- TypeScript is pinned to ^6 because `@astrojs/check` does not support TS 7 yet.
- Markdown uses the `unified()` processor from `@astrojs/markdown-remark` with `rehype-sanitize` (Astro 7 defaults to the Satteri processor, which does not run rehype plugins).
- Layout: `content/` (posts + images, the only folder the S4 panel may write to) and `site/` (Astro project, scripts, tests).
- `panel/`: content panel, separate npm package: Astro 7 (server output) on Cloudflare Workers + D1, `@astrojs/cloudflare` 15 and the `cf` CLI (not wrangler). Tests run against a real local D1 through Miniflare 5.
- Content schema (single source of truth): `site/src/content/post-schema.ts`. Markdown body rules: `site/src/content/body-rules.ts`. CI gate: `site/scripts/content-gate.ts`. Site gate and panel must share both, never duplicate them.
- Never invent package names, versions, flags or APIs. If you cannot verify them (lockfile, docs, `npm view`), say so.

## Commands
Run from `site/`:
- `npm ci` install (lockfile is authoritative)
- `npm run dev` local dev server; `npm run build` static build to `site/dist/`; `npm run preview`
- `npm run check` typecheck + content schema (`astro check`)
- `npm run lint` ESLint + Prettier check; `npm run format` to fix formatting
- `npm run validate:content` content gate (front matter schema, no raw HTML, link schemes, local images)
- `npm test` Vitest: content gate, post helpers, and a real build against synthetic fixtures (`tests/fixtures/content`, via `CONTENT_DIR`) asserting routes, metadata, no JS, no external resources and no broken links
Panel, run from `panel/` (needs `npm ci` in `site/` too: it imports the schema and body rules from there): `npm ci`, `npm run dev` (applies local migrations, serves http://localhost:4322), `npm run check`, `npm run lint`, `npm test`, `npm run build`.
CI (`.github/workflows/ci.yml`) runs: ci, validate:content, check, lint, test, build. Actions pinned by SHA.

## Non-negotiable rules (each must be testable)
1. Site is fully static. No server-side user data, no forms that collect personal data in S1.
2. No cookies and no third-party scripts/trackers by default. Any exception needs an ADR.
3. Separate origins by design: `www` (site), `admin` (panel), `app` (clinical system). Never share cookies/sessions across them.
4. Content is generic and educational. No individualized prescription, no patient testimonials, no before/after photos, no promises of results.
5. Every post: author name + CRN, publication date, reviewed date, and a non-empty `references` list. CI must fail otherwise (content schema is the single source of truth).
6. Nutritional data shown on the site must cite its source (table name + version). Citation is mandatory, not optional.
7. Markdown is restricted: no raw HTML, no inline scripts, no `javascript:` links. Images are validated and stripped of EXIF.
8. No secrets in the repo, in CI logs or in client bundles. Use env vars / secret manager.
9. Security headers (CSP, etc.) are part of the definition of done for any deploy-related change.
10. The panel fails closed: a production build rejects every request unless identity is verified. The local identity exists only under `import.meta.env.DEV`. Approved revisions and the audit log are immutable.

## Status handling
Items marked "proposto" or "pendente" in `docs/` are NOT decisions. If a task depends on one, ask the user; do not assume.
Clinical/nutritional claims are the nutritionist's decision. Implement mechanisms, never invent claims.

## Scope discipline
- Incremental, atomic changes within the requested scope. Warn before touching unrelated files.
- When a decision changes, update `docs/` in the same commit.

## Where things are
- Requirements: @docs/01-requirements.md
- Architecture: @docs/02-architecture.md
- Content policy (YMYL/ethics): @docs/03-content-policy.md
- Security: @docs/04-security.md
- Roadmap: @docs/05-roadmap.md
- Decisions: @docs/decisions.md and `docs/adr/`
- Open questions: @docs/pending.md

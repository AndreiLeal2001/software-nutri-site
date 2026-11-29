# software-nutri-site

Public blog/site of SOFTWARE NUTRI (educational nutrition content, authored by a licensed nutritionist) plus a small Git-based content panel (later phase).
This repo holds NO clinical system code and NO patient data. The clinical app lives in the `software-nutri` repo.

## Current phase
S0/S1: static site running LOCALLY. No domain, no cloud, no panel yet. See @docs/05-roadmap.md.

## Language
- Code, identifiers, schemas, commit messages: English.
- Docs and user-facing site copy: pt-BR.

## Stack
- PROPOSED, not confirmed: static site generator (Astro suggested) + Markdown/MDX content + TypeScript.
- Before writing code: enter plan mode, confirm the stack with the user, list trade-offs. Do not scaffold before approval.
- Never invent package names, versions, flags or APIs. If you cannot verify them (lockfile, docs, `npm view`), say so.

## Commands
- Fill in after the stack is approved (dev, build, lint, typecheck, test). Keep this list accurate.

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

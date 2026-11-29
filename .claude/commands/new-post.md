---
description: Scaffold a new blog post draft that satisfies the content schema
argument-hint: <slug> "<title>"
---
Create a new draft post for: $ARGUMENTS

1. Read `docs/03-content-policy.md` and the content schema (once it exists).
2. Create `content/posts/<slug>.md` with all required front matter, `status: draft`, empty `references` list marked TODO, and no body claims.
3. Do NOT write clinical content. Leave body sections as outlined headings for the nutritionist.
4. Run `npm run validate:content` from `site/` and report the result. A post with TODO references is expected to FAIL the gate until the nutritionist fills them in; never add placeholder or invented references to make it pass.

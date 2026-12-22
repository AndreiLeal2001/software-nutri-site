# software-nutri-site

Blog/site público do SOFTWARE NUTRI (`site/`) e painel de conteúdo em kanban (`panel/`).

Comece lendo `CLAUDE.md` e `docs/00-overview.md`. Tudo roda localmente por enquanto.

## Site
```
cd site
npm ci
npm run dev
```
Abra http://localhost:4321.

## Painel
Precisa do `npm ci` do site antes, porque usa as mesmas regras de conteúdo.
```
cd panel
npm ci
npm run dev
```
Abra http://localhost:4322. Na primeira vez, confirme a criação do banco local. Os dados ficam só no seu computador, em `panel/.cloudflare/`; apagar essa pasta apaga os posts do painel.

No PowerShell, se `npm` for bloqueado, use `npm.cmd`.

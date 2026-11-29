# Decisões (site)

| Decisão | Valor | Status |
|---|---|---|
| Blog desvinculado do sistema | Sim; origens separadas | decidido |
| Objetivo do blog | B: autoridade/audiência | decidido |
| Escopo do blog | Exclusivo da nutricionista; portfólio do fundador; não comercializado. O produto comercial é o sistema clínico (outra URL, só um link no site) | decidido |
| Quem escreve | Nutricionista (autora e validadora) | decidido |
| Painel | Próprio, baseado em Git (GitHub) | decidido |
| Ordem | Site antes do painel | decidido |
| Execução inicial | Local; domínio e nuvem depois | decidido |
| Painel | Decap CMS com backend GitHub e fluxo editorial (plano B da ADR-001 acionado) | proposto (ADR-002) |
| Gerador estático | Astro 7 + TypeScript 6 + Markdown puro (sem MDX) | decidido (S0) |
| Estrutura | `content/` na raiz (único alvo do painel) + `site/` (projeto Astro) | decidido (S0) |
| Categorias | Enum provisório `geral` até definição da nutricionista | proposto |
| Status no build | Só `published` é gerado; `draft`, `review` e `archived` não geram página nem aparecem em listas | decidido (S1) |
| Tags | Fora por ora; só categorias (schema não tem tags) | decidido (S1) |
| Link para o `app` (SITE-05) | Entra só na S3, quando o destino existir | decidido (S1) |
| Acessibilidade automatizada (Playwright + axe) | S2 | decidido (S1) |
| Identidade visual | Provisória: paleta "feira" (verde-folha, couve, maracujá, beterraba), Bricolage Grotesque + Literata auto-hospedadas (OFL), fatia de limão em CSS como motivo | proposto |
| Hospedagem/CDN | Cloudflare Pages (`www` e `admin`) + Worker para OAuth do Decap | proposto (ADR-002) |
| E-mail, domínio | — | pendente |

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
| Painel: implementação | Workers + D1, login via Cloudflare Access, kanban, rascunhos no D1, publicação automática via GitHub App após CI verde | decidido (ADR-002, ADR-003) |
| Perfis do painel | Perfil único na primeira versão; SuperAdmin/Admin adiados | decidido (ADR-003) |
| Ordem | Painel local (P0, P1) antes da S2; publicação e login depois | decidido (ADR-003) |
| Custos no painel | Painel de métricas adiado; sem acesso à cobrança | decidido (ADR-003) |
| Visibilidade do repositório | Público, após limpeza de `docs/`; histórico do Git mantido como está (risco avaliado como baixo) | decidido |
| Gerador estático | Astro 7 + TypeScript 6 + Markdown puro (sem MDX) | decidido (S0) |
| Estrutura | `content/` na raiz (único alvo do painel) + `site/` (projeto Astro) | decidido (S0) |
| Categorias | Enum provisório `geral` até definição da nutricionista | proposto |
| Status no build | Só `published` é gerado; `draft`, `review` e `archived` não geram página nem aparecem em listas | decidido (S1) |
| Tags | Fora por ora; só categorias (schema não tem tags) | decidido (S1) |
| Link para o `app` (SITE-05) | Entra só na S3, quando o destino existir | decidido (S1) |
| Acessibilidade automatizada (Playwright + axe) | S2 | decidido (S1) |
| Identidade visual | Provisória: paleta "feira" (verde-folha, couve, maracujá, beterraba), Bricolage Grotesque + Literata auto-hospedadas (OFL), fatia de limão em CSS como motivo | proposto |
| Hospedagem/CDN | Cloudflare Pages (`www`) + Cloudflare Workers (`admin`) | decidido (ADR-002) |
| E-mail, domínio | — | pendente |

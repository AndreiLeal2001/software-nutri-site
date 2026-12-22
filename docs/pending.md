# Pendências (site)

- [x] Confirmar stack em plan mode: Astro 7 aprovado (S0).
- [ ] Lista fechada de categorias (nutricionista). Hoje: só `geral`.
- [ ] Formato do CRN (validação hoje é permissiva, só exige texto não vazio).
- [ ] Revisão de conformidade com as normas do CFN antes de publicar.
- [ ] Disclaimer padrão redigido pela nutricionista (hoje: texto provisório com marcador `[PENDENTE]` em `site/src/lib/site.ts`).
- [ ] Textos da apresentação (home) e da página Sobre (marcadores `[PENDENTE]`).
- [ ] 2–3 posts reais validados pela nutricionista (critério de pronto da S1).
- [ ] Identidade visual: validar a proposta provisória (tokens em `site/src/styles/global.css`) ou substituir.
- [ ] Tagline da home (`TAGLINE` em `site/src/lib/site.ts`): texto provisório, confirmar com a nutricionista.
- [ ] Arquivar (fora deste repositório) a evidência de licença das tabelas nutricionais.
- [ ] WhatsApp direct link: entra ou não?
- [x] Decidir ADR-002: painel próprio em Workers + D1, publicação automática, perfis SuperAdmin e Admin.
- [x] Tornar o repositório público após o merge da limpeza de `docs/` (histórico do Git aceito como está).
- [ ] Após público: proteção da `main`, auto-merge, aprovação de CI para PRs de forks, secret scanning e push protection.
- [ ] `css-what` vulnerável via `astro > svgo` (moderada, só em build): aguardar versão corrigida do `svgo`. Não usar `npm audit fix --force` (faria downgrade do Astro).
- [ ] Criar a GitHub App do painel (permissão mínima, só este repositório).
- [ ] Domínio.

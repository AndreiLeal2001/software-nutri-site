# ADR-002: hospedagem do site e painel de conteúdo com Decap CMS

Status: **proposto** (aguarda decisão do fundador). Data: 29/11/2026.
Relacionada: ADR-001 (aciona o plano B previsto nela).

## Contexto
- **Escopo (decidido pelo fundador em 29/11/2026):** o blog é exclusivo da nutricionista e serve de portfólio do fundador. **Não será comercializado.** O produto comercial é o sistema clínico, em outra URL; o site só tem um link para ele (SITE-05). O site público não tem autenticação.
- Consequência: a exigência de conta GitHub para a autora afeta **uma única pessoa interna**, não clientes. A objeção comercial a contas GitHub vale para o sistema clínico, não para este painel.
- A nutricionista está escrevendo os posts e precisa publicá-los sem depender do desenvolvedor.
- O painel exige estar acessível pela internet, com login: depende de hospedagem e domínio (antes previstos para a S2).
- ADR-001 previa painel próprio (2–3 semanas parciais) com Decap CMS como plano B. Para uma única autora, um painel próprio é esforço desproporcional; o controle de qualidade já está no schema, no gate de CI e na revisão por PR.
- Requisitos: SSEC-01 (headers), SSEC-04 (upload), SSEC-05 (MFA), SSEC-06 (menor privilégio, branch protection), SSEC-08 (origens separadas).

## Decisão proposta
1. **Hospedagem:** Cloudflare Pages para `www` (site) e `admin` (painel), projetos separados.
2. **Painel:** Decap CMS com backend GitHub e **fluxo editorial** (cada post vira um PR; merge após CI verde e aprovação do fundador).
3. **Login do painel:** conta GitHub da autora, com 2FA obrigatório. A troca OAuth roda em um handler mínimo (Cloudflare Worker), pois o backend GitHub do Decap não tem fluxo PKCE sem servidor documentado (existe para GitLab).
4. **Fonte única do schema:** a configuração do Decap (`config.yml`) é **gerada** a partir de `site/src/content/post-schema.ts` no build; teste falha se divergir. O gate de CI continua sendo a autoridade final.

## Alternativas consideradas
| Alternativa | Por que não (agora) |
|---|---|
| Painel próprio (ADR-001 original) | 2–3 semanas para uma usuária; mais superfície de segurança para manter |
| Firebase Hosting | Atende; empate técnico. Tráfego gratuito de 10 GB/mês com excedente a US$ 0,15/GB; funções exigem plano Blaze (pague pelo uso) |
| Edição direta no GitHub web | Zero código, mas exige Markdown e front matter à mão. Serve como **ponte** até o painel existir |
| Decap Turbo (hospedado) | Remove o handler OAuth, mas adiciona terceiro com acesso ao repositório |

## Consequências
- **Custo:** Cloudflare Pages no plano gratuito (banda e requisições estáticas ilimitadas, 500 builds/mês, `_headers` para CSP/HSTS). Worker de OAuth dentro da cota gratuita (a confirmar). Domínio próprio: custo anual.
- **Segurança:**
  - Segredo do OAuth App apenas no ambiente do Worker; nunca no repositório.
  - CSP restritiva no `admin`; Decap empacotado no nosso build (sem script de CDN de terceiros).
  - Headers do `_headers` não se aplicam a respostas geradas por funções: o Worker define seus próprios headers.
  - Uploads: só jpg/png/webp/avif, limite de tamanho, EXIF removido em passo de CI; o gate rejeita o resto.
- **Bloqueante — proteção da `main`:** com repositório **privado** no GitHub Free, regras de proteção de branch não ficam disponíveis (a confirmar no plano da conta). Sem elas, a permissão de escrita da autora permitiria push direto na `main`. Saídas: (a) plano pago do GitHub; (b) tornar o repositório do site público (o conteúdo já é público). **Decisão do fundador.**
- **Dependência:** Decap CMS (MIT, versão 3.18.0 publicada em nov/2026). Plano de saída: o conteúdo é Markdown no Git; trocar o editor não afeta o site.

## Pontos a confirmar na implementação
- Cota gratuita e limites atuais do Cloudflare Workers.
- API do Decap 3.x para fluxo editorial e mídia no backend GitHub.
- Plano do GitHub e visibilidade do repositório.

## Fontes
- Cloudflare Pages: https://pages.cloudflare.com/ · limites: https://developers.cloudflare.com/pages/platform/limits · headers: https://developers.cloudflare.com/pages/configuration/headers/
- Firebase pricing plans: https://firebase.google.com/docs/projects/billing/firebase-pricing-plans
- Decap backends: https://decapcms.org/docs/backends-overview/ · GitHub backend: https://decapcms.org/docs/github-backend/ · GitLab PKCE: https://decapcms.org/docs/gitlab-backend/
- GitHub, PKCE para OAuth apps: https://github.com/orgs/community/discussions/15752

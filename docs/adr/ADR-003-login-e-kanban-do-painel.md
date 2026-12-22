# ADR-003: login do painel via Cloudflare Access e fluxo editorial em kanban

Status: **aceito** em 22/12/2026. Substitui, na ADR-002, o item 5 (login), os itens de perfil marcados abaixo como adiados e os controles de senha, TOTP, recuperação e sessão. O restante da ADR-002 continua válido.

## Contexto
- A ADR-002 previa senha + TOTP próprios com custo zero. O plano gratuito do Workers dá 10 ms de CPU por requisição; o OWASP recomenda 600 mil iterações de PBKDF2-HMAC-SHA256, que custaram ~100 ms em teste local. As duas coisas não cabem juntas.
- A nutricionista precisa criar, atualizar e publicar sozinha, com um quadro kanban.

## Decisão
1. **Login:** Cloudflare Access na frente do painel, com MFA. O Worker também valida a identidade recebida (defesa em profundidade). Nenhuma senha, sessão ou código de recuperação no nosso código.
2. **Falha fechada:** enquanto o Access não estiver ligado (P3), o build de produção recusa toda requisição. A identidade local só existe em `astro dev` e só responde em localhost.
3. **Kanban:** Rascunho → Em revisão → Publicado → Arquivado. Um cartão por post.
4. **Revisão imutável:** aprovar grava uma cópia congelada do post (`revisions`). A publicação lê dessa cópia, nunca do texto em edição. Editar um post aprovado devolve o cartão para Rascunho sem mexer na versão aprovada.
5. **Imagens:** reduzidas e regravadas como JPEG no navegador, o que descarta EXIF. O servidor recusa o que não for JPEG e regrava o arquivo só com os segmentos necessários para exibir a imagem. Ficam no D1 até a publicação.
6. **Ferramentas:** `@astrojs/cloudflare` 15 e a CLI `cf`, que substituiu o `wrangler` nessa versão do adapter.

## Regras do fluxo
| De | Para | Condição |
|---|---|---|
| Rascunho | Em revisão | — |
| Em revisão | Rascunho | — |
| Em revisão | Publicado | Validação completa sem pendências + confirmação explícita |
| Publicado | Rascunho | Abre nova versão; a aprovada permanece |
| Publicado | Arquivado | Retira a versão do site |
| Arquivado | Rascunho | — |

A data de publicação é a da primeira aprovação; a data de revisão é a da aprovação mais recente.

## Adiado (fora da primeira versão)
Modo manutenção, painel de métricas, gestão de usuários no painel e diferença entre SuperAdmin e Admin. Com duas pessoas, as políticas do Access bastam.

## Alternativas descartadas
| Alternativa | Motivo |
|---|---|
| Senha + TOTP próprios | Exige plano pago e código de autenticação para manter |
| Notion como painel | Menor esforço, mas o fundador optou pelo painel próprio |

## Riscos e pendências
- A GitHub App (P2) terá escrita no repositório inteiro. O CI deve barrar PRs dela fora de `content/`, com a checagem no próprio workflow.
- A regra `require_extra_approval_for_unattributed_changes` da `protect-main` pode travar o merge automático: testar no P2.
- Medir o consumo de CPU no plano gratuito antes de abrir o painel (P3).
- O cadastro do Cloudflare Zero Trust pode exigir cartão mesmo no plano gratuito: confirmar no P3.

## Etapas
| Etapa | Entrega |
|---|---|
| P0 | Esta ADR e a base do painel |
| P1 | Kanban e editor rodando localmente |
| P2 | Publicação via GitHub App |
| P3 | Access e painel no ar (depende da S2 e do domínio) |

## Fontes
- Limites do Workers: https://developers.cloudflare.com/workers/platform/limits/
- Access em Workers: https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- MFA independente: https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/independent-mfa/

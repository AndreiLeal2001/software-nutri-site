# Requisitos do site

Status: `decidido` | `proposto` | `pendente`

## Funcionais
| ID | Requisito | Fase | Status |
|---|---|---|---|
| SITE-01 | Home com destaque de posts recentes e apresentação da profissional | S1 | proposto |
| SITE-02 | Listagem de posts com categorias/tags | S1 | proposto |
| SITE-03 | Página de post com autoria (nome + CRN), datas de publicação e revisão, referências | S1 | decidido |
| SITE-04 | Página "Sobre" da profissional | S1 | proposto |
| SITE-05 | Link de entrada para o sistema (`app`) para pacientes/profissionais | S1 | decidido (existência); destino na S3 |
| SITE-06 | SEO técnico YMYL: metadados, sitemap, dados estruturados, canonical | S2 | decidido |
| SITE-07 | Aviso de conteúdo educativo, não substitui consulta | S1 | decidido |
| SITE-08 | Newsletter | pós-S3 | adiado |
| SITE-09 | Link direto de conversa (WhatsApp) sem dado de saúde na mensagem pré-preenchida | ? | pendente |
| PAINEL-01..n | Painel de conteúdo em Git (ver ADR-001) | S4 | decidido (abordagem) |

## Não funcionais
- Estático, sem cookies por padrão, sem scripts de terceiros por padrão.
- Acessibilidade (WCAG 2.2 AA como meta; confirmar escopo).
- Performance: Core Web Vitals bons em mobile.
- Segurança: ver `04-security.md`.
- Layout preservado: o painel não permite alterar o template, só conteúdo.

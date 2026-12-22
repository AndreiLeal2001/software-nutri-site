# Roadmap do site

| Fase | Entrega | Critério de pronto |
|---|---|---|
| S0 | Decisão de stack (plan mode) + scaffold local | `dev`/`build`/`lint` rodando; schema de conteúdo com CI |
| S1 | Site estático local: home, listagem, post, sobre, aviso | Navegável localmente; 2–3 posts reais validados pela nutricionista |
| S2 | Domínio + hospedagem + headers + SEO técnico | Deploy automatizado; headers verificados |
| S3 | Link de entrada para o sistema (`app`) | Depende do F0 do sistema clínico |
| S4 | Painel kanban em Git, em etapas P0 a P3 (ADR-003) | Autora publica sem tocar em código; limite de esforço 2–3 semanas parciais |

Regra: uma fase por vez; plano antes de código. Exceção decidida em 22/12/2026: P0 e P1 do painel rodam localmente antes da S2.

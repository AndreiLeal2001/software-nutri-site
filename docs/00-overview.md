# Visão geral: site

## Objetivo
Site público do SOFTWARE NUTRI com blog de conteúdo educativo e dicas básicas de nutrição, escrito pela nutricionista (esposa do fundador, caso de uso e validadora clínica). Objetivo escolhido: **B**, conversão por autoridade e audiência (não venda direta).

## Papéis LGPD
- Plataforma é **controladora** dos dados do site público (visitas, eventual newsletter futura).
- Dado de paciente NÃO passa por este repositório nem por este site.

## Decisões estruturais
- Blog **desvinculado** do sistema clínico: sites e origens separados (`www`, `admin`, `app`).
- Site estático. Conteúdo versionado em Git.
- Painel de gerenciamento próprio, baseado em Git (fase posterior). Plano B: Decap CMS se a v1 do painel passar de 2–3 semanas parciais.
- Site vem **antes** do painel.
- Execução inicial **local**; domínio e nuvem depois.

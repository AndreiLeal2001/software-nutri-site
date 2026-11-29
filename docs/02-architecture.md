# Arquitetura do site

## Visão
```
content/ (Markdown + front matter)  --build-->  site estático (www)
        ^
        | commits/PRs (fase painel)
   painel (admin) --GitHub App (permissão mínima)--> repositório
```

## Decisões
- Gerador estático: **decidido** Astro 7 (S0). Eleventy descartado por exigir schema manual; Next.js export descartado por runtime React desnecessário.
- Markdown restrito em duas camadas: gate de CI (`site/scripts/content-gate.ts`) e `rehype-sanitize` no render.
- Schema de conteúdo é **fonte única**: valida formulário do painel, backend do painel e gate de CI.
- Markdown restrito, sem HTML cru.
- Imagens: validação de tipo/tamanho, remoção de EXIF, otimização no build.
- Hospedagem/CDN: **pendente** (fase de nuvem, após domínio).

## Painel (fase S4)
- Autenticação com MFA; autorização restrita à(s) autora(s).
- Escreve via GitHub App com permissão mínima, abre PR ou commit em branch protegida conforme ADR-001.
- CI endurecido: ações pinadas por SHA, sem `pull_request_target` com código não confiável, secrets mínimos.

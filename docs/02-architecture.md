# Arquitetura do site

## Visão
```
content/ (Markdown + front matter)  --build-->  site estático (www)
        ^
        | commits/PRs (fase painel)
   painel (admin) --GitHub App (permissão mínima)--> repositório
```

## Decisões
- Gerador estático: **proposto** Astro (confirmar em plan mode). Alternativas a comparar: Eleventy, Next.js export. Critério: simplicidade, zero JS por padrão, content collections com schema.
- Schema de conteúdo é **fonte única**: valida formulário do painel, backend do painel e gate de CI.
- Markdown restrito, sem HTML cru.
- Imagens: validação de tipo/tamanho, remoção de EXIF, otimização no build.
- Hospedagem/CDN: **pendente** (fase de nuvem, após domínio).

## Painel (fase S4)
- Autenticação com MFA; autorização restrita à(s) autora(s).
- Escreve via GitHub App com permissão mínima, abre PR ou commit em branch protegida conforme ADR-001.
- CI endurecido: ações pinadas por SHA, sem `pull_request_target` com código não confiável, secrets mínimos.

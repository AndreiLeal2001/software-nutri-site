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
- Hospedagem/CDN: **decidido** Cloudflare Pages (ADR-002). Domínio pendente.

## Painel (fase S4, ADR-002)
- Cloudflare Workers + D1, origem `admin`. Login com senha + TOTP; perfis SuperAdmin e Admin.
- Rascunhos no D1; publicação via GitHub App (permissão mínima) abre PR com merge automático após CI verde.
- CI endurecido: ações pinadas por SHA, sem `pull_request_target` com código não confiável, secrets mínimos.

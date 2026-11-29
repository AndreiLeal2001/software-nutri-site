# Segurança do site e do painel

| ID | Controle | Fase |
|---|---|---|
| SSEC-01 | Headers: CSP restritiva, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy | S2 (nuvem) |
| SSEC-02 | Sem cookies/scripts de terceiros por padrão; exceção exige ADR | S1 |
| SSEC-03 | Markdown sem HTML cru; links com esquema permitido | S1 |
| SSEC-04 | Upload: tipo, tamanho, nome sanitizado, EXIF removido | S4 |
| SSEC-05 | Painel com senha + TOTP, códigos de recuperação, perfis SuperAdmin/Admin checados no servidor (ADR-002) | S4 |
| SSEC-06 | GitHub App com permissão mínima (só este repositório); `main` protegida; CI obrigatório antes do merge automático (sem revisão humana, ADR-002); reversão pelo SuperAdmin | S4 |
| SSEC-07 | CI: ações pinadas por SHA, secret scanning e push protection (repositório público), dependabot/auditoria de dependências | S1+ |
| SSEC-08 | Origens separadas www/admin/app | S2+ |
| SSEC-09 | Nenhum segredo no repositório; `.gitignore` cobre `.env*`, `.dev.vars`, chaves e estado local do Wrangler/D1 | S1 |
| SSEC-10 | Repositório público: rascunhos só no D1; nenhum material de referência privado (contratos, prints, evidências) versionado | S4 |

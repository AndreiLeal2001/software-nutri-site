# Segurança do site e do painel

| ID | Controle | Fase |
|---|---|---|
| SSEC-01 | Headers: CSP restritiva, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy | S2 (nuvem) |
| SSEC-02 | Sem cookies/scripts de terceiros por padrão; exceção exige ADR | S1 |
| SSEC-03 | Markdown sem HTML cru; links com esquema permitido | S1 |
| SSEC-04 | Upload: tipo, tamanho, nome sanitizado, EXIF removido | S4 |
| SSEC-05 | Painel com MFA e menor privilégio | S4 |
| SSEC-06 | GitHub App com permissão mínima; branch protection; revisão obrigatória | S4 |
| SSEC-07 | CI: ações pinadas por SHA, secret scanning (disponibilidade depende do plano GitHub: **não verificado**), dependabot/auditoria de dependências | S1+ |
| SSEC-08 | Origens separadas www/admin/app | S2+ |
| SSEC-09 | Nenhum segredo no repositório | S1 |

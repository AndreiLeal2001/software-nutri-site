# ADR-002: hospedagem do site e painel de conteúdo próprio

Status: **aceito** em 29/11/2026; login e perfis **substituídos pela ADR-003** em 22/12/2026. Detalha a ADR-001 (painel próprio baseado em Git).

## Contexto
- O blog é exclusivo da nutricionista e serve de portfólio do fundador. **Não é comercializado.** O produto comercial é o sistema clínico, em outra URL; o site só tem um link para ele (SITE-05). O site público não tem autenticação.
- A autora precisa publicar sem depender do desenvolvedor e **sem conta no GitHub**.
- O conteúdo não é dado sensível, mas o painel tem permissão de escrita no repositório: um painel comprometido publicaria conteúdo de saúde em nome de uma profissional com CRN. O login pode ser simples, não frouxo.
- O repositório do site será **público** (portfólio e proteção de branch sem custo), após limpeza de `docs/`.

## Decisão
1. **Hospedagem:** Cloudflare Pages para `www` (site estático). Painel em `admin` (origem separada) rodando em **Cloudflare Workers** com banco **D1**.
2. **Painel próprio** (Astro em modo servidor no Workers), reaproveitando `post-schema.ts` e `content-gate.ts` como fonte única de validação.
3. **Rascunhos ficam no D1, nunca no Git.** Só conteúdo publicado vai para o repositório público.
4. **Publicação automática:** "Publicar" cria branch e PR via **GitHub App** (permissão mínima, só este repositório); com CI verde, o merge é automático e o site é reconstruído.
5. **Login:** senha (hash forte) + **TOTP** (RFC 6238, apps como Google ou Microsoft Authenticator) + códigos de recuperação. Sem cadastro público: convite de uso único gerado pelo SuperAdmin.
6. **Perfis:**

| Ação | SuperAdmin (fundador) | Admin (nutricionista) |
|---|---|---|
| Criar, editar, publicar, despublicar posts; enviar imagens | sim | sim |
| Painel informativo (posts, imagens, armazenamento, últimas publicações) | sim | sim |
| Gerenciar usuários, resetar MFA, revogar sessões | sim | não |
| Modo manutenção (tirar o site do ar) e reverter publicação | sim | não |
| Log de auditoria | completo | só as próprias ações |

7. **Painel informativo sem acesso à cobrança:** mostra só métricas de uso derivadas do próprio painel e do repositório. Nenhuma chave de API de cobrança no painel; custos são vistos direto na conta da Cloudflare.

## Controles de segurança
| Tema | Controle |
|---|---|
| Senha | Hash forte; função exata (PBKDF2 nativo do runtime ou Argon2 em WebAssembly) confirmada para o Workers na implementação |
| TOTP | 6 dígitos, 30 s, tolerância de ±1 janela, bloqueio de reuso do mesmo código; segredo cifrado (AES-GCM) com chave em secret do Worker |
| Recuperação | 10 códigos de uso único guardados como hash; sem e-mail: o SuperAdmin reseta via CLI |
| Sessão | Cookie `__Host-`, `HttpOnly`, `Secure`, `SameSite=Strict`; ociosidade 30 min, máximo 12 h; id aleatório guardado como hash; revogável |
| Abuso | Limite de tentativas por IP e por conta, bloqueio progressivo, erros genéricos |
| CSRF | `SameSite=Strict` + verificação de `Origin` + token nas ações que alteram estado |
| Autorização | Checagem de perfil no servidor em toda rota; nada decidido só na interface |
| Upload | Tipo real pelo conteúdo (jpg, png, webp, avif), limite de tamanho, nome gerado; EXIF removido no CI (o runtime de borda não tem biblioteca de imagem) |
| Publicação automática | Gate de CI barra conteúdo inválido; todo merge notifica o dono do repositório; SuperAdmin reverte em um clique; auditoria registra quem publicou |
| Segredos | Chave privada da GitHub App e chaves de cifragem só em secrets do Worker; nunca no repositório |
| Headers | CSP restritiva, `X-Frame-Options: DENY`, `noindex` no `admin` |
| Repositório público | CI de PRs de forks exige aprovação; workflows de PR sem secrets; deploy só em push na `main` |

## Alternativas descartadas
| Alternativa | Motivo |
|---|---|
| Decap CMS com backend GitHub | Exige conta GitHub da autora |
| Repositório privado + plano pago do GitHub | Custo recorrente; perde o valor de portfólio |
| Login pelo provedor de identidade do sistema clínico | Acopla o site ao produto comercial e depende da F0 |

## Consequências
- **Custo:** ~US$ 0 nas cotas gratuitas de Pages, Workers e D1 (limites atuais a confirmar na implementação). Domínio: custo anual.
- **Esforço:** 2–3 semanas parciais (limite da ADR-001), em três entregas com PR: (1) login com MFA e perfis; (2) editor, rascunhos no D1 e integração com a GitHub App; (3) upload, pré-visualização e painel informativo.
- **Pendências do fundador:** domínio; criar a GitHub App (passo a passo fornecido); habilitar proteção da `main` e auto-merge após o repositório ficar público.

## Fontes
- Cloudflare Pages: https://pages.cloudflare.com/ · limites: https://developers.cloudflare.com/pages/platform/limits · headers: https://developers.cloudflare.com/pages/configuration/headers/
- TOTP: RFC 6238 (https://www.rfc-editor.org/rfc/rfc6238)

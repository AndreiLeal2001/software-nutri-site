# ADR-001: site estático + painel de conteúdo baseado em Git

Status: aceito (abordagem); detalhes de implementação a confirmar.

## Contexto
A nutricionista precisa adicionar/remover/editar textos mantendo o layout. O fundador prefere autoria própria usando Git/VS Code e GitHub. Conteúdo é YMYL.

## Decisão
Site estático com conteúdo em Markdown no Git. Painel pequeno e próprio escreve no repositório via GitHub App com permissão mínima. Schema de conteúdo como fonte única (formulário, backend, CI).

## Alternativas
- CMS headless/SaaS: menos código, mas terceiro com acesso ao conteúdo e custo recorrente.
- Decap CMS: plano B se a v1 estourar o limite de esforço.
- WordPress: superfície de ataque maior e manutenção contínua.

## Consequências
- Controle total e histórico auditável via Git.
- Custo: construir e manter o painel; riscos de segurança do painel (MFA, uploads, GitHub App) devem ser tratados desde o desenho.

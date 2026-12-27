# Histórico de versões

## Não lançado

### Corrigido (acesso e reservas)

- O site avisa quando o servidor está acordando, repete a leitura sozinho e mantém a conta aberta em quedas de rede.
- Sessão encerrada volta para a entrada com um aviso, fecha janelas abertas e limpa os dados da conta.
- O comprovante aparece mesmo quando a estante não atualiza.
- O link de senha abre com outra conta em uso, e o convite da equipe tem link e texto próprios.
- Exemplar reservado marcado como danificado: a reserva passa para outro exemplar ou é cancelada com aviso ao aluno.
- Parâmetro ausente e caractere nulo respondem 400, não 500.

### Alterado (dependências)

- Vite, Capacitor e outras ferramentas atualizados por alertas de segurança; Dependabot e `npm audit` na CI.

### Alterado (hospedagem)

- A Vercel publica só o site e repassa `/api` para a API na Altare; a API deixa de rodar na Vercel. `docs/VERCEL.md` e `docs/ALTARE.md` descrevem o formato.

### Adicionado (hospedagem na Altare)

- Workflow que publica as imagens da API e do site no GHCR depois das verificações na `main`.
- O nginx do site aceita `API_UPSTREAM` e `DNS_RESOLVER`, para falar com a API por qualquer nome (o `compose` continua igual).
- Guia `docs/ALTARE.md` para subir site, API e banco na Altare com o plano grátis.

### Adicionado (publicação)

- `vercel.json` com dois serviços na Vercel: o site estático e a API Java em contêiner, no mesmo endereço com HTTPS. Guia em `docs/VERCEL.md`.
- A API aceita o endereço do banco no formato do Neon (`DATABASE_URL_UNPOOLED` ou `DATABASE_URL`) quando `DB_URL` não é definido, com testes.

### Adicionado (pessoas)

- Página **Pessoas** para a bibliotecária: importação da lista de alunos por CSV com prévia, busca de alunos, contas da equipe com convite por link e desativação de contas.

### Adicionado (distribuição, Android e novas funções)

- Imagem Docker da API e `compose` com PostgreSQL, API e site atrás do nginx, com job de CI que sobe a pilha e a verifica.
- App Android com Capacitor, ícones da marca e APK de debug gerado na CI.
- Leitura do QR da reserva pela câmera, no site e no app, coberta por teste com câmera simulada.
- Perfis de monitoria e bibliotecária; mural de avisos publicado pela equipe; cadastro de livros e exemplares pela bibliotecária.
- Recuperação de senha por link enviado por e-mail.


### Adicionado

- API Java (Spring Boot, Hibernate, Flyway, PostgreSQL) com autenticação, acervo, reservas, retirada e devolução, e 25 testes automatizados com PostgreSQL real, incluindo corridas concorrentes.
- Telas de primeiro acesso, cadastro, login e recuperação de senha, com papéis de aluno e equipe conferidos no servidor.
- Scripts `api-dev.sh` e `api-verify.sh`, job `api` na CI e testes de navegador contra a API real.

### Alterado

- O frontend deixou de usar dados em memória: catálogo, estante e atendimento vêm da API e persistem.
- Acabamento premium do catálogo e dos detalhes (#1).

### Removido

- O botão "Ver como equipe" e o domínio de demonstração em memória do frontend.

## 0.1.0-alpha.1 — 2026-10-22

Primeira prévia navegável do EstanteGil. Pré-release acadêmica com dados fictícios; ainda não é a entrega completa com backend Java ou APK.

### Adicionado

- Catálogo responsivo com busca, categorias, detalhes e indicação da monitoria.
- Reserva com QR code e código legível.
- Atendimento manual, confirmação de retirada, devolução e cancelamento em memória.
- Verificações de limite, prazo, repetição e condição dos exemplares.
- Identidade visual aprovada, mural ilustrativo e documentação do produto.
- Testes de domínio e de navegador em desktop e dimensão de Android.
- Distribuição web, imagem Docker sem root e automação de releases/Packages.

### Pendente

- Backend Java/Hibernate, PostgreSQL e autenticação real.
- Leitura de QR pela câmera, APK e publicação HTTPS da aplicação.
- Cadastro de acervo e publicação real de avisos.

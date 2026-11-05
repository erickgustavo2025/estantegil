# Histórico de versões

## Não lançado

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

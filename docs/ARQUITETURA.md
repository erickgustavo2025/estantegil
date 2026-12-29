# Arquitetura prevista

```mermaid
flowchart LR
  Android[Android / Capacitor] -->|HTTPS| API[Java / Spring Boot]
  Web[React no navegador] -->|HTTPS| API
  API --> Hibernate[Hibernate / JPA]
  Hibernate --> DB[(PostgreSQL)]
```

Monorepositório com `apps/web` e `apps/api`. A interface compartilha componentes entre web e Android. Uma API concentra autenticação, autorização, regras e transações. O banco guarda obras, exemplares, alunos, contas, reservas, empréstimos e avisos.

## Estado atual

A API Java (`apps/api`) está implementada: Spring Boot 3.5, Hibernate/JPA, Flyway e PostgreSQL. O frontend não guarda regra de negócio nem dados: lê tudo da API e mostra o que o servidor decide. O perfil `demo` da API cria acervo, alunos e uma conta de equipe fictícios. O contrato de transições da antiga prévia em memória virou casos de teste da API.

- Disponibilidade, limite de livros e prazos são decididos no servidor, em transação. Índices únicos parciais impedem duas reservas ativas da mesma cópia mesmo sob concorrência.
- Autorização por papel (aluno ou equipe) em cada rota; o aluno nunca recebe o exemplar interno nem dados de outros alunos.
- Sessão por token aleatório em `Authorization: Bearer`, com hash no banco e revogação. Sem cookies, então sem CSRF.
- Em desenvolvimento, o Vite encaminha `/api` para a API. No `compose`, o nginx faz o mesmo, preservando o `Host`: para a API, o site é sempre da mesma origem. O banco só existe na rede interna do `compose`.
- O app Android (Capacitor) roda a mesma interface com origem `http://localhost` e fala com a API pelo endereço embutido no build ou informado na tela de entrada. Essa origem precisa estar em `CORS_ALLOWED_ORIGINS`.
- Perfis: aluno; monitoria (atendimento e mural); bibliotecária (atendimento, mural e acervo em `/api/admin`).
- A leitura de QR é feita no navegador (jsQR sobre a câmera), igual no site e no app, sem plugin nativo.

## Publicação

APK contém somente cliente e endereço público da API. Segredos pertencem ao servidor. Usar subdomínio HTTPS fornecido pela hospedagem; não é necessário comprar domínio. Plano gratuito e disponibilidade precisam ser verificados antes da apresentação.

## Decisões

- Sem microsserviços: uma API permite rastrear a transação inteira de reserva/retirada.
- Sem cópia do histórico do projeto antigo: requisitos e tecnologias do backend são diferentes.
- Lockfiles versionados; builds, APKs e dados locais excluídos do Git. O APK de teste é distribuído pelas versões do GitHub.
- A assinatura de APK, quando configurada, usa keystore externo ao repositório.

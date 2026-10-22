# Arquitetura prevista

```mermaid
flowchart LR
  Android[Android / Capacitor] -->|HTTPS| API[Java / Spring Boot]
  Web[React no navegador] -->|HTTPS| API
  API --> Hibernate[Hibernate / JPA]
  Hibernate --> DB[(PostgreSQL)]
```

Monorepositório com `apps/web` e `apps/api`. A interface compartilha componentes entre web e Android. Uma API concentra autenticação, autorização, regras e transações. O banco guarda obras, exemplares, alunos, contas, reservas, empréstimos e avisos.

## Primeira etapa

A prévia visual roda apenas em React. O adaptador `domain/demo.ts` deixa explícito que o estado é fictício e volátil. Não é backend de produção nem substituto para Hibernate. O contrato de transições pode ser reaproveitado como casos de teste da API.

## Publicação

APK contém somente cliente e endereço público da API. Segredos pertencem ao servidor. Usar subdomínio HTTPS fornecido pela hospedagem; não é necessário comprar domínio. Plano gratuito e disponibilidade precisam ser verificados antes da apresentação.

## Decisões

- Sem microsserviços: uma API permite rastrear a transação inteira de reserva/retirada.
- Sem cópia do histórico do projeto antigo: requisitos e tecnologias do backend são diferentes.
- Lockfiles versionados; builds, APKs e dados locais excluídos do Git. APKs poderão ser distribuídos por releases.
- A assinatura de APK, quando configurada, usa keystore externo ao repositório.

# API EstanteGil

Backend Java 21 com Spring Boot 3.5, Hibernate/JPA, Flyway e PostgreSQL. Concentra autenticação, autorização e as regras de reserva, retirada e devolução; o cliente só exibe o que o servidor decide.

## Estrutura

```text
src/main/java/com/estantegil/api/
  auth/         pessoas, contas, sessões, limite de tentativas e filtro Bearer
  catalog/      obras, exemplares e disponibilidade
  circulation/  reserva, retirada, devolução e atendimento da equipe
  config/       segurança, propriedades, erros e relógio
  demo/         dados fictícios (perfil demo) e criação da primeira conta da equipe
src/main/resources/db/migration/   esquema versionado (Flyway)
```

## Endpoints

| Método e caminho | Quem | O que faz |
| --- | --- | --- |
| `POST /api/auth/first-access` | público | confere matrícula e nascimento |
| `POST /api/auth/register` | público | cria e-mail e senha e abre a sessão |
| `POST /api/auth/login` | público | abre a sessão |
| `POST /api/auth/reset-password` | público | nova senha por matrícula e nascimento (prévia) |
| `POST /api/auth/logout`, `GET /api/me` | autenticado | encerra a sessão; dados de quem está logado |
| `GET /api/books`, `GET /api/policy` | autenticado | acervo com disponibilidade; regras vigentes |
| `GET /api/loans/mine`, `POST /api/reservations`, `DELETE /api/reservations/{id}` | aluno | estante, reservar, cancelar |
| `GET /api/service/holds`, `/loans`, `/lookup?code=` | equipe | filas e busca por código |
| `POST /api/service/circulation/{id}/checkout`, `/return` | equipe | confirma a entrega; registra a devolução |
| `POST /api/demo/reset` | só com token | reinicia os dados fictícios (testes de navegador) |

Erros voltam como `{"error": "mensagem em português"}`. A sessão é um token aleatório no cabeçalho `Authorization: Bearer`; só o hash SHA-256 dele fica no banco.

## Garantias de consistência

- Uma cópia só entra em uma reserva ou empréstimo ativo: índice único parcial no banco, mais trava das cópias da obra na transação.
- O limite de livros por aluno é verificado com a linha do aluno travada, então requisições paralelas não o ultrapassam.
- Reservas vencidas são encerradas antes de cada operação e nunca bloqueiam uma cópia.

## Rodar e testar

Requer Docker. Nada é instalado no sistema: Maven, Java e PostgreSQL rodam em contêineres.

```bash
scripts/api-verify.sh        # compila e roda os testes com um PostgreSQL descartável
scripts/api-dev.sh           # sobe a API de demonstração em http://127.0.0.1:8081
scripts/api-dev.sh stop      # remove os contêineres da API de demonstração
```

O perfil `demo` cria dados fictícios (veja o README da raiz). Em produção, não use esse perfil: crie a primeira conta da equipe com `BOOTSTRAP_STAFF_EMAIL` e `BOOTSTRAP_STAFF_PASSWORD` (mínimo de 12 caracteres).

## Configuração

| Variável | Padrão | Uso |
| --- | --- | --- |
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | local, sem senha | conexão PostgreSQL |
| `PORT` | `8081` | porta HTTP |
| `CORS_ALLOWED_ORIGINS` | vazio | origens extras (por exemplo, o app Android) |
| `BOOTSTRAP_STAFF_EMAIL`, `BOOTSTRAP_STAFF_PASSWORD` | vazio | primeira conta da equipe |
| `DEMO_RESET_TOKEN` | vazio | habilita `POST /api/demo/reset` no perfil demo |

As regras de empréstimo (`estantegil.policy.*`: 2 livros, 7 dias, 24 horas de reserva) são provisórias e precisam ser confirmadas com a escola.

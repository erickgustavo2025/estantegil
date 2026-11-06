# API EstanteGil

Backend Java 21 com Spring Boot 3.5, Hibernate/JPA, Flyway e PostgreSQL. Concentra autenticação, autorização e as regras de reserva, retirada e devolução; o cliente só exibe o que o servidor decide.

## Estrutura

```text
src/main/java/com/estantegil/api/
  admin/        gestão do acervo pela bibliotecária
  auth/         pessoas, contas, sessões, limite de tentativas, recuperação e filtro Bearer
  catalog/      obras, exemplares e disponibilidade
  circulation/  reserva, retirada, devolução e atendimento da equipe
  config/       segurança, propriedades, erros e relógio
  demo/         dados fictícios (perfil demo) e criação da primeira bibliotecária
  notices/      mural de avisos
src/main/resources/db/migration/   esquema versionado (Flyway)
```

## Endpoints

| Método e caminho | Quem | O que faz |
| --- | --- | --- |
| `POST /api/auth/first-access` | público | confere matrícula e nascimento |
| `POST /api/auth/register` | público | cria e-mail e senha e abre a sessão |
| `POST /api/auth/login` | público | abre a sessão |
| `POST /api/auth/forgot-password` | público | envia o link de recuperação (resposta sempre igual) |
| `POST /api/auth/reset-with-token` | público | nova senha com o link do e-mail |
| `POST /api/auth/reset-password` | público | nova senha por matrícula e nascimento (alternativa) |
| `POST /api/auth/logout`, `GET /api/me` | autenticado | encerra a sessão; dados de quem está logado |
| `GET /api/books`, `GET /api/policy` | autenticado | acervo com disponibilidade; regras vigentes |
| `GET /api/loans/mine`, `POST /api/reservations`, `DELETE /api/reservations/{id}` | aluno | estante, reservar, cancelar |
| `GET /api/service/holds`, `/loans`, `/lookup?code=` | monitoria e bibliotecária | filas e busca por código |
| `POST /api/service/circulation/{id}/checkout`, `/return` | monitoria e bibliotecária | confirma a entrega; registra a devolução |
| `GET /api/notices` | autenticado | mural, do mais novo para o mais antigo |
| `POST /api/notices`, `DELETE /api/notices/{id}` | monitoria e bibliotecária | publica e remove avisos |
| `GET /api/admin/books/{id}/copies` | bibliotecária | exemplares e o estado de cada um |
| `POST /api/admin/books`, `/books/{id}/copies`, `/copies/{id}/condition` | bibliotecária | cadastra livro, adiciona exemplar, tira ou devolve à circulação |
| `GET /api/admin/students?q=` | bibliotecária | busca alunos por nome ou matrícula (sem data de nascimento) |
| `POST /api/admin/students/import?apply=` | bibliotecária | confere ou importa o CSV da secretaria, tudo ou nada |
| `GET /api/admin/staff`, `POST /api/admin/staff`, `POST /api/admin/staff/{id}/invite` | bibliotecária | lista, cria e reconvida a equipe |
| `POST /api/admin/people/{id}/active` | bibliotecária | desativa ou reativa uma pessoa |
| `POST /api/demo/reset` | só com token | reinicia os dados fictícios (testes de navegador) |

Erros voltam como `{"error": "mensagem em português"}`. A sessão é um token aleatório no cabeçalho `Authorization: Bearer`; só o hash SHA-256 dele fica no banco.

## Garantias de consistência

- Uma cópia só entra em uma reserva ou empréstimo ativo: índice único parcial no banco, mais trava das cópias da obra na transação.
- O limite de livros por aluno é verificado com a linha do aluno travada, então requisições paralelas não o ultrapassam.
- Reservas vencidas são encerradas antes de cada operação e nunca bloqueiam uma cópia.

## Formato do CSV de alunos

Cabeçalho com `matrícula`, `nome`, `nascimento` e, opcional, `turma`, sem diferença entre maiúsculas e acentos. Separador `;` ou `,` (o que o Excel exporta), campos entre aspas aceitos, datas em `dd/mm/aaaa` ou `aaaa-mm-dd`, até 5.000 alunos e 1 MB. Uma linha inválida bloqueia a importação inteira, e o erro informa só o número da linha e o problema.

## Rodar e testar

Requer Docker. Nada é instalado no sistema: Maven, Java e PostgreSQL rodam em contêineres.

```bash
scripts/api-verify.sh        # compila e roda os testes com um PostgreSQL descartável
scripts/api-dev.sh           # sobe a API de demonstração em http://127.0.0.1:8081
scripts/api-dev.sh stop      # remove os contêineres da API de demonstração
```

Também há uma imagem Docker (`apps/api/Dockerfile`), usada pelo `compose.yaml` da raiz.

O perfil `demo` cria dados fictícios (veja o README da raiz). Em produção, não use esse perfil: crie a primeira conta de bibliotecária com `BOOTSTRAP_STAFF_EMAIL` e `BOOTSTRAP_STAFF_PASSWORD` (mínimo de 12 caracteres).

## Configuração

| Variável | Padrão | Uso |
| --- | --- | --- |
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | local, sem senha | conexão PostgreSQL |
| `PORT` | `8081` | porta HTTP |
| `CORS_ALLOWED_ORIGINS` | vazio | origens extras (por exemplo, o app Android) |
| `BOOTSTRAP_STAFF_EMAIL`, `BOOTSTRAP_STAFF_PASSWORD` | vazio | primeira conta da equipe |
| `DEMO_RESET_TOKEN` | vazio | habilita `POST /api/demo/reset` no perfil demo |
| `APP_PUBLIC_URL` | `http://localhost:8080` | endereço usado no link de recuperação |
| `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` | vazio | SMTP; sem host, nenhum e-mail é enviado |
| `ESTANTEGIL_MAIL_FROM` | `EstanteGil <nao-responda@estantegil.local>` | remetente dos e-mails |

As regras de empréstimo (`estantegil.policy.*`: 2 livros, 7 dias, 24 horas de reserva) são provisórias e precisam ser confirmadas com a escola.

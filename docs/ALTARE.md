# Publicar na Altare

A Altare roda imagens Docker com endereço HTTPS e oferece PostgreSQL 17 gerenciado. No plano **Always Free** cabem o site, a API e o banco do EstanteGil sem gastar Bolts: apps usam a reserva da equipe (6 GB de memória, 150% de CPU, 10 GB de disco e 4 vagas de app), e o Postgres tem 1 banco de 256 MB de memória e 1 GB de disco.

> **Hoje a API roda no Render e o banco no Neon** ([RENDER.md](RENDER.md)): a Altare ficou sem capacidade para novos apps em novembro de 2026. Este guia continua valendo para quem quiser voltar para lá.
>
> **Na época, o projeto usava o site na Vercel e só a API e o banco na Altare**: veja [VERCEL.md](VERCEL.md). Pule o passo 4 (app do site); ele serve a quem quiser tudo na Altare.

```text
navegador / app Android
        │  https://estantegil.go.altare.global
        ▼
  app "estantegil" (nginx, site)  ──/api──►  app "estantegil-api" (Java)  ──►  Postgres da Altare
                                  rede privada (.internal)                      (TLS)
```

Os dois apps vêm de imagens privadas no GHCR que a CI publica sozinha a cada merge na `main` (workflow **Imagens**): `ghcr.io/erickgustavo2025/estantegil-api:main` e `ghcr.io/erickgustavo2025/estantegil-web:main`. Elas são `linux/amd64`, que é o que a Altare roda.

## 1. Imagens privadas e um token de leitura

Os pacotes do GHCR ficam **privados** (é como o workflow os cria), então a Altare precisa de um login para baixá-los. Crie um token só para isso:

1. No GitHub: **Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token (classic)**.
2. Nome `altare-leitura-ghcr`, validade (por exemplo, 1 ano) e **apenas** a permissão `read:packages`. O GitHub só aceita o token clássico para pacotes.
3. Copie o token na hora (ele não aparece de novo) e guarde-o num gerenciador de senhas. Você vai colá-lo nos dois apps da Altare, nos passos 3 e 4. **Não o coloque em arquivos do repositório, em chat ou em issues.**

Quando o token expirar ou for revogado, a Altare deixa de conseguir baixar as imagens novas (o app que já está rodando continua). Crie outro e troque em **Settings → Image** de cada app.

Confira em **Actions → Imagens** que a última execução na `main` passou, e que `estantegil-api` e `estantegil-web` aparecem em `github.com/erickgustavo2025?tab=packages`, ainda como **Private**.

Se um dia preferir tornar os pacotes públicos, a Altare baixa sem login: em cada pacote, **Package settings → Danger Zone → Change visibility**. A imagem só contém o site compilado e o `.jar` da API; segredos ficam nas variáveis do app.

## 2. Banco de dados

1. **Storage → Postgres → Create database**. Nome `estantegil`, região **United States** (a mais próxima do Brasil entre as listadas), o menor tamanho e 1 GB de disco.
2. Espere cerca de 1 minuto até ficar pronto.

## 3. App da API

1. **Apps → New app → Docker image**, imagem `ghcr.io/erickgustavo2025/estantegil-api:main`. Ligue **Private registry** e informe o usuário `erickgustavo2025` e o token do passo 1. Depois, **Check**: a porta deve vir como `8081`.
2. Nome `estantegil-api`, a mesma região do banco, **memória de 768 MB ou mais** (a JVM precisa) e CPU de 50% a 100%.
3. Ligue **Update automatically**: a cada merge na `main`, a Altare puxa a imagem nova em até 15 minutos.
4. Variáveis (você digita; não coloque senhas em lugar nenhum além deste formulário):

   | Variável | Valor |
   | --- | --- |
   | `BOOTSTRAP_STAFF_EMAIL` | e-mail da bibliotecária |
   | `BOOTSTRAP_STAFF_PASSWORD` | senha com **12 caracteres ou mais** |
   | `APP_PUBLIC_URL` | `https://<endereço do site>` (passo 4) |
   | `CORS_ALLOWED_ORIGINS` | `https://<endereço do site>,http://localhost` (o `http://localhost` é do app Android) |

   **Não** defina `SPRING_PROFILES_ACTIVE`: o perfil `demo` deixaria a conta `equipe@estantegil.test` e a senha de demonstração, públicas no README, abertas na internet. Também não defina `DEMO_RESET_TOKEN`.
5. No banco, em **Overview → Connect to an app**, escolha `estantegil-api` e **Connect**. A Altare cria `DATABASE_URL` e `PG*` e reinicia o app. A API entende `DATABASE_URL` sozinha, com TLS.
6. Ao subir, o Flyway cria as tabelas e a API cria a conta da bibliotecária. O log do app mostra `Conta inicial da equipe criada`.

## 4. App do site (opcional: só se não usar a Vercel)

1. **Apps → New app → Docker image**, imagem `ghcr.io/erickgustavo2025/estantegil-web:main`, com **Private registry** (mesmo usuário e token) e **Check**. A porta deve vir como `8080`.
2. Nome `estantegil`, a mesma região, memória de 128 MB já basta.
3. Variáveis:

   | Variável | Valor |
   | --- | --- |
   | `API_UPSTREAM` | `http://estantegil-api.internal:8081` |
   | `DNS_RESOLVER` | `100.100.100.100` |

   O nome interno do app da API aparece em **Team → Network → Private network**. Se o nome curto `.internal` não resolver, use o completo (`estantegil-api.<equipe>.internal`).
4. Anote o endereço `https://….go.altare.global` do app. Volte ao app da API e confira `APP_PUBLIC_URL` e `CORS_ALLOWED_ORIGINS` com esse endereço (alterar variáveis reinicia o app).

## 5. Conferir

```bash
curl -s https://<endereço da API>/actuator/health                          # {"status":"UP"}
curl -s -o /dev/null -w '%{http_code}\n' https://<endereço da API>/api/books   # 401: a API responde e exige login
```

Entre no site com o e-mail e a senha da bibliotecária definidos no passo 3. Depois do primeiro login, **apague as variáveis `BOOTSTRAP_STAFF_EMAIL` e `BOOTSTRAP_STAFF_PASSWORD`** do app da API (isso o reinicia): a conta já existe, e a senha deixa de ficar guardada em texto. O acervo começa vazio: cadastre os livros em **Acervo → Cadastrar livro**. Alunos entram pela importação de CSV em **Pessoas**, o que só deve ser feito com a aprovação da escola (dados de menores, LGPD).

## 6. App Android

Na página do repositório, em **Settings → Secrets and variables → Actions → Variables**, crie `ANDROID_API_URL` com `https://<endereço do site>`. O próximo APK sai com o endereço embutido, sem a caixa "Servidor da biblioteca". Veja [ANDROID.md](ANDROID.md).

## Se algo falhar

| Sintoma | Causa provável |
| --- | --- |
| `/api/...` responde 502 | `API_UPSTREAM` ou `DNS_RESOLVER` errados, ou a API ainda subindo (leva uns 30 segundos) |
| O site abre, mas o login dá erro de rede | `CORS_ALLOWED_ORIGINS` sem o endereço exato do site (com `https://`, sem barra no fim) |
| A API reinicia sozinha | memória baixa demais: suba para 1 GB; veja **Logs** do app |
| `BOOTSTRAP_STAFF_PASSWORD` rejeitada no log | menos de 12 caracteres |
| Nenhum e-mail de recuperação chega | falta SMTP (`SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`); sem ele, a bibliotecária entrega os convites e links |

## Limites do plano grátis

- Backup do banco diário, guardado por **3 dias**. Para mais, o Altare Plus guarda 7.
- Sem SLA de disponibilidade.
- Se o plano mudar ou a equipe passar do que inclui, a Altare cobra em Bolts; a documentação dela lista os preços.
- O endereço `go.altare.global` pode ser trocado por um domínio próprio na página **Network** do app (CNAME).

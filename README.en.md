<div align="center">
  <img src="apps/web/public/brand/estantegil.png" alt="EstanteGil" width="220" />
  <h1>EstanteGil</h1>
  <p>The school library, from discovery to return.</p>
  <p><strong>Java · Hibernate · PostgreSQL · React · Android</strong></p>
  <p><a href="https://github.com/erickgustavo2025/estantegil/actions/workflows/ci.yml"><img src="https://github.com/erickgustavo2025/estantegil/actions/workflows/ci.yml/badge.svg" alt="Automated checks" /></a></p>
</div>

[Português](README.md) · **English**

An academic library prototype for ETE Adv. José David Gil Rodrigues. Students discover books and track reservations. Monitors and library staff handle collection, returns and notices.

The website and Android app use a Java API with Spring, Hibernate and PostgreSQL for accounts, sessions, catalog entries, reservations, loans and announcements. Demo records are fictional. Release signing for Android is pending.

## A loan from both perspectives

A student reserves an available copy and receives a QR code. Staff check the reservation and confirm collection in person to start the loan. A copy in good condition becomes available again after return. Manual entry is available and scanning alone never confirms collection.

## Features

| Feature | Status |
| --- | --- |
| Visual identity | Approved proposal |
| First access | Student ID and birth date with attempt limits |
| Email login | BCrypt and revocable sessions |
| Password reset | SMTP link or student ID and date of birth |
| Roles | Student, monitor and librarian checked on every request |
| Catalog, search and categories | Live availability from the database |
| Reservation and QR receipt | Stored in PostgreSQL |
| QR camera scan | Website on HTTPS or localhost and Android app |
| Collection and return | Staff confirmation required |
| Cancellation and damaged copies | Stored in the database |
| Notices | Monitors and librarians publish, everyone reads |
| Books and copies | Librarian only |
| Student CSV import | Librarian only, preview and atomic import |
| Staff invitations | Librarians invite monitors and librarians by link |
| Account activation | Librarians can disable accounts and immediately revoke sessions |
| Android | CI debug APK, release signing pending |
| Docker | Compose for database, API and web |
| Renewals, waiting list and reports | Planned |

## Structure

```text
apps/
  api/             API Java: autenticação, acervo, circulação e persistência (Hibernate, Flyway)
  web/
    public/        Marca e capas ilustrativas
    src/
      components/  Componentes e diálogos compartilhados
      domain/      Tipos compartilhados
      features/    Catálogo, estante, atendimento e mural
      lib/         Cliente da API, formatação de texto e datas
      state/       Sessão, dados do servidor e navegação
      styles/      Tokens e estilos responsivos
    tests/         Fluxos reproduzíveis no navegador
docs/              Decisões, arquitetura e instruções
scripts/           Rotinas reproduzíveis do projeto
.github/workflows/ Verificações automatizadas
```

The previous Node.js project was not copied here. The Java backend meets the academic requirement.

## Run the preview

Use Node.js 22.12 or later (CI uses 24) and Docker. The API, Maven, Java and PostgreSQL run in containers.

```bash
git clone https://github.com/erickgustavo2025/estantegil.git
cd estantegil
scripts/api-dev.sh          # terminal 1: PostgreSQL + API em http://127.0.0.1:8081
cd apps/web && npm ci
npm run dev                 # terminal 2: abra http://localhost:5173
```

The first run downloads images and dependencies. The web development server proxies `/api`. Stop with Ctrl+C in terminal 1 or `scripts/api-dev.sh stop`.

### Test data

The demo profile creates fictional records. See the [Portuguese demo table](README.md#dados-de-teste) for sample identities and the local staff login. The staff password is defined in `apps/api/src/main/resources/application-demo.yml`. Student accounts begin unregistered. To try CSV import as the librarian, open **Pessoas** and paste the header `matricula;nome;nascimento;turma` followed by sample records.

### Try the workflow

1. Select **Primeiro acesso**, confirm the student information and create an email login.
2. Find **Dom Casmurro** and select **Reservar livro**.
3. View the QR code and note the reservation code.
4. Sign out and log in as a staff member.
5. Enter the code, verify the record and choose **Confirmar retirada**.
6. Open the loan in **Devoluções** and record the return.
7. Sign back in as the student to check availability.

Use **Escanear QR code** to scan a receipt from another screen. Refreshing preserves the data and the session while the tab stays open.

## Verification

API tests use disposable PostgreSQL:

```bash
scripts/api-verify.sh
```

Frontend in `apps/web`:

```bash
npm run format:check
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e        # sobe a API de demonstração sozinho (precisa de Docker)
```

API tests cover first access, rate limits, sessions, roles, loan limits, expiry, copy locks, damage and concurrent reservations. Browser tests use the real API and database with desktop and mobile dimensions, resetting data between tests. Test the APK on a physical device separately. Use `npm run preview` for a production web preview. GitHub Actions runs checks on main and PRs.

## Releases and packages

Previews such as `v0.1.0-alpha.1` include notes, the compiled site, a Docker image and SHA-256 checksums. Prereleases leave `latest` unchanged.

- [Downloads](https://github.com/erickgustavo2025/estantegil/releases)
- [Private web package](https://github.com/erickgustavo2025/estantegil/pkgs/container/estantegil-web)
- [Release policy](docs/RELEASES.md)
- [Changelog](CHANGELOG.md)

### Docker

```bash
cp .env.example .env        # defina DB_PASSWORD
docker compose up -d --build --wait
scripts/smoke-stack.sh      # confere proxy, login, papéis e segurança dos contêineres
```

Visit `http://localhost:8080`. Nginx forwards `/api` and the database has no public port. Use `API_PROFILE=demo` for sample data. For regular use, configure `API_PROFILE=default`, `BOOTSTRAP_STAFF_EMAIL` and `BOOTSTRAP_STAFF_PASSWORD`. Set `MAIL_HOST` and related settings for email recovery. The published `v0.1.0-alpha.1` image predates the API.

### Deployment

The [Vercel website](https://estantegil.vercel.app) forwards requests to the [Render API](https://estantegil-api.onrender.com) with Neon PostgreSQL. See [Vercel](docs/VERCEL.md), [Render](docs/RENDER.md) and the [previous Altare setup](docs/ALTARE.md).

### Android

See [Android setup](docs/ANDROID.md) for the CI test APK, API configuration and signing requirements.

## Development practice

Keep demo data separate. Exclude secrets, environment files, APKs, local databases and test reports from Git. Use fictional configuration examples, reproducible tests and small commits with prefixes such as `feat`, `fix`, `docs` and `chore`.

## Documentation

- [Product rules](docs/PRODUTO.md)
- [Security](docs/SEGURANCA.md)
- [Design](DESIGN.md)
- [User experience](UX-CONTRACT.md)
- [Architecture](docs/ARQUITETURA.md)
- [Android](docs/ANDROID.md)
- [Altare](docs/ALTARE.md)
- [Vercel](docs/VERCEL.md)
- [Assets and credits](docs/ASSETS.md)

## Next steps

Sign the release APK with your own keystore and test on a physical device. Confirm loan rules with the school, store the app session securely and add renewals and a waiting list.

[Public Trello board](https://trello.com/b/5vgjkoRp)

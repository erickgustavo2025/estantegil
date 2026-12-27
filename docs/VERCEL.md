# Site na Vercel, API no Render, banco no Neon

O site (arquivos estáticos) fica na Vercel, que dá o endereço `https://<projeto>.vercel.app` e cuida do HTTPS. A API Java roda no Render (veja [RENDER.md](RENDER.md)) e o PostgreSQL é o Neon, criado pela própria Vercel em **Storage**. A Vercel repassa as chamadas `/api` para a API, então para o navegador e para o app Android tudo continua num endereço só.

```text
navegador / app ──► https://estantegil.vercel.app
                       ├─ /api/...  ──(a Vercel repassa)──► https://estantegil-api.onrender.com ──► Postgres do Neon
                       └─ o resto   ──► site React (arquivos estáticos)
```

O repasse está no `vercel.json` da raiz:

- **Build:** `npm --prefix apps/web ci` e `npm --prefix apps/web run build`, com saída em `apps/web/dist`. O diretório raiz do projeto na Vercel é a raiz do repositório.
- **`/api/*`:** vai para `https://estantegil-api.onrender.com/api/*`. Esse endereço está escrito no arquivo, porque a Vercel não lê variáveis nessa regra. Se a API mudar de lugar, troque só aqui: o site e o APK seguem juntos.
- **O resto:** cai no `index.html` (o site é uma aplicação de página única).
- **Política de segurança (CSP):** continua `connect-src 'self'`, porque o navegador só fala com o próprio endereço da Vercel.

## O que a API precisa saber

No serviço da API, estas variáveis liberam o site (alterar variáveis reinicia o serviço):

| Variável | Valor |
| --- | --- |
| `CORS_ALLOWED_ORIGINS` | `https://estantegil.vercel.app,http://localhost` (o `http://localhost` é do app Android) |
| `APP_PUBLIC_URL` | `https://estantegil.vercel.app` |

A API vê o repasse da Vercel como uma chamada de outra origem, por isso o endereço do site precisa estar em `CORS_ALLOWED_ORIGINS`. As **prévias de pull request** da Vercel têm outro endereço (`…-git-<branch>-….vercel.app`) e recebem erro de CORS, a não ser que você o acrescente à lista, separado por vírgula.

## Publicar

Cada merge na `main` publica o site sozinho. Cada pull request ganha uma prévia, mas o login dela só funciona se a API aceitar o endereço da prévia.

## Bom saber

- **Banco do Neon.** Em **Storage → estantegildb → .env.local** ficam as strings de conexão. A API usa a `DATABASE_URL_UNPOOLED` (sem o pooler), porque as migrações do Flyway precisam de uma conexão de sessão.
- **Dois provedores.** O site depende da Vercel e a API, do Render. Se a API estiver dormindo, o site abre, avisa que o servidor está acordando e tenta de novo sozinho.
- **App Android.** O APK da CI aponta para `https://estantegil.vercel.app` (veja [ANDROID.md](ANDROID.md)) e passa pelo mesmo repasse do site.
- **Se algo falhar**, os registros do site ficam em **Deployments → (o deploy) → Logs** na Vercel, e os da API, em **Logs** do serviço no Render.

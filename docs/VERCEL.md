# Site na Vercel, API e banco na Altare

O site (arquivos estáticos) fica na Vercel, que dá o endereço `https://<projeto>.vercel.app` e cuida do HTTPS. A API Java e o PostgreSQL ficam na Altare (veja [ALTARE.md](ALTARE.md)). A Vercel repassa as chamadas `/api` para a API, então para o navegador tudo continua num endereço só.

```text
navegador ──► https://estantegil.vercel.app
                 ├─ /api/...  ──(a Vercel repassa)──► https://estantegil-api.go.altare.global ──► Postgres da Altare
                 └─ o resto   ──► site React (arquivos estáticos)
```

O repasse está no `vercel.json` da raiz:

- **Build:** `npm --prefix apps/web ci` e `npm --prefix apps/web run build`, com saída em `apps/web/dist`. O diretório raiz do projeto na Vercel é a raiz do repositório.
- **`/api/*`:** vai para `https://estantegil-api.go.altare.global/api/*`. Esse endereço está escrito no arquivo, porque a Vercel não lê variáveis nessa regra. Se o app da API na Altare tiver outro endereço, troque aqui.
- **O resto:** cai no `index.html` (o site é uma aplicação de página única).
- **Política de segurança (CSP):** continua `connect-src 'self'`, porque o navegador só fala com o próprio endereço da Vercel.

## O que a API precisa saber

No app da API, na Altare, estas variáveis liberam o site (alterar variáveis reinicia o app):

| Variável | Valor |
| --- | --- |
| `CORS_ALLOWED_ORIGINS` | `https://estantegil.vercel.app,http://localhost` (o `http://localhost` é do app Android) |
| `APP_PUBLIC_URL` | `https://estantegil.vercel.app` |

A API vê o repasse da Vercel como uma chamada de outra origem, por isso o endereço do site precisa estar em `CORS_ALLOWED_ORIGINS`. As **prévias de pull request** da Vercel têm outro endereço (`…-git-<branch>-….vercel.app`) e recebem erro de CORS, a não ser que você o acrescente à lista, separado por vírgula.

## Publicar

Cada merge na `main` publica o site sozinho. Cada pull request ganha uma prévia, mas o login dela só funciona se a API aceitar o endereço da prévia.

## Bom saber

- **Banco do Neon.** Quem configurou a Vercel antes pode ter criado um banco no Neon e as variáveis `DATABASE_URL*` do projeto. Elas deixam de ser usadas, porque quem acessa o banco agora é a API na Altare, e o banco do Neon fica sem dados novos. Pode apagá-lo quando quiser; os dados que estavam lá não migram sozinhos.
- **Dois provedores.** O site depende da Vercel e a API, da Altare. Se a API estiver parada, o site abre, mas o login e o catálogo dão erro de rede.
- **App Android.** Gere o APK com `ANDROID_API_URL=https://estantegil-api.go.altare.global` (veja [ANDROID.md](ANDROID.md)), falando direto com a API, sem passar pela Vercel.
- **Se algo falhar**, os registros do site ficam em **Deployments → (o deploy) → Logs** na Vercel, e os da API, em **Console** do app na Altare.

# Publicar na Vercel com banco no Neon

Este guia coloca o EstanteGil no ar num endereço público com HTTPS, sem instalar nada no computador. Tudo é feito pelo navegador.

## Como fica

```text
navegador ──► https://<projeto>.vercel.app
                 ├─ /api/...  ──► API Java (Spring + Hibernate) num contêiner da Vercel ──► PostgreSQL no Neon
                 └─ o resto   ──► site React (arquivos estáticos)
```

- O `vercel.json` na raiz descreve os dois serviços: `web` (o site) e `api` (a API Java, montada a partir de `apps/api/Dockerfile`).
- O banco continua sendo acessado só pela API Java, com Hibernate. O Neon apenas hospeda o PostgreSQL.
- A API entende sozinha o endereço que o Neon cria (`DATABASE_URL_UNPOOLED` ou `DATABASE_URL`). Quem define `DB_URL` continua usando o formato JDBC de antes.
- O Flyway cria as tabelas na primeira subida.

## Passo a passo

### 1. Criar o projeto na Vercel

1. Entre em [vercel.com](https://vercel.com) com a conta do GitHub.
2. **Add New → Project** e escolha o repositório `estantegil`. Se ele não aparecer, use **Adjust GitHub App Permissions** e libere o repositório.
3. Dê um nome ao projeto (por exemplo, `estantegil`). O endereço será `https://<nome>.vercel.app`; anote-o.
4. Deixe o diretório raiz como está (a raiz do repositório). **Ainda não clique em Deploy**: abra **Environment Variables** e cadastre as variáveis do passo 3. Se já tiver feito o deploy, tudo bem: cadastre depois e faça um **Redeploy**.

### 2. Criar o banco no Neon

1. No projeto da Vercel, abra a aba **Storage → Create Database → Neon**.
2. Aceite os termos, escolha o plano gratuito e a região **US East (N. Virginia)**, a mesma em que a Vercel roda a API por padrão.
3. Conecte o banco ao projeto em todos os ambientes. A Vercel cria `DATABASE_URL` e `DATABASE_URL_UNPOOLED` sozinha.

### 3. Variáveis de ambiente

Em **Settings → Environment Variables**, cadastre:

| Nome | Valor | Para quê |
| --- | --- | --- |
| `PORT` | `8081` | Porta em que a API escuta dentro do contêiner |
| `SPRING_PROFILES_ACTIVE` | `demo` | Cria o acervo e as contas fictícias do README |
| `CORS_ALLOWED_ORIGINS` | `https://<nome>.vercel.app` | Libera o site a chamar a API |
| `APP_PUBLIC_URL` | `https://<nome>.vercel.app` | Endereço usado no link de recuperação de senha |

Opcionais: `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` e `ESTANTEGIL_MAIL_FROM` (os mesmos nomes do bloco `api` do `compose.yaml`) para enviar e-mails, e `BOOTSTRAP_STAFF_EMAIL`/`BOOTSTRAP_STAFF_PASSWORD` para uso real com o perfil `default`.

### 4. Publicar e conferir

1. **Deployments → Redeploy** (ou o primeiro **Deploy**). A primeira montagem da API baixa as dependências do Maven e leva alguns minutos.
2. Abra `https://<nome>.vercel.app` e entre com `equipe@estantegil.test` e a senha `biblioteca-demo-26`.
3. Daqui em diante, cada merge no `main` publica sozinho. Cada pull request ganha um endereço de prévia.

## Bom saber

- **Primeira requisição lenta.** Sem acesso por 5 minutos, a Vercel desliga a API; a próxima requisição espera o Java subir (de 10 a 20 segundos). O Neon também hiberna o banco, mas acorda em menos de um segundo. Antes de uma apresentação, abra o site uma vez.
- **Beta.** Contêineres e serviços estão em Beta na Vercel.
- **Prévias de PR** usam outro endereço. Para testá-las, inclua esse endereço em `CORS_ALLOWED_ORIGINS`, separado por vírgula.
- **App Android.** Gere o APK com `ANDROID_API_URL=https://<nome>.vercel.app` (veja [ANDROID.md](ANDROID.md)) e acrescente `http://localhost` a `CORS_ALLOWED_ORIGINS`.
- **Se algo falhar**, os registros ficam em **Deployments → (o deploy) → Logs**. Erro de banco na subida quase sempre é o passo 2 incompleto.

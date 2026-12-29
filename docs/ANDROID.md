# App Android

O app é a mesma interface web empacotada com Capacitor 8 (`apps/web/android`). Ícones e telas de abertura saem da marca aprovada com `scripts/android-assets.py`.

## Baixar o APK de teste

Cada push e pull request gera um APK de debug no GitHub Actions (job `android`). Na página da execução, em **Artifacts**, baixe `estantegil-debug-apk`. Ele fica disponível por 14 dias e não é assinado para loja: o Android vai pedir permissão para instalar apps de fontes desconhecidas.

## Página de download no site

O site tem a página `/baixar` (link "Baixar o app Android" na tela de entrada), com as instruções de instalação. O APK fica nas [versões do GitHub](https://github.com/erickgustavo2025/estantegil/releases), e não dentro do Git. O endereço, o tamanho e o SHA-256 mostrados na página vêm de `apps/web/src/features/download/app.json`.

Para publicar um APK novo (baixado do artefato `estantegil-debug-apk` da CI), com o GitHub CLI conectado:

```bash
bash scripts/update-apk.sh caminho/do/app-debug.apk
git add apps/web/src/features/download/app.json
git commit -m "chore(android): atualiza o APK da página de download"
```

O script cria uma versão `app-AAAA-MM-DD` com o arquivo e atualiza o `app.json`. O site passa a oferecer o APK novo quando a mudança entra na `main`. Como cada build de debug usa uma assinatura própria, quem já tem o app instalado precisa desinstalá-lo antes de instalar uma versão nova.

## Apontar para a API

O app precisa de uma API acessível pela rede:

- **Com endereço embutido:** defina a variável de repositório `ANDROID_API_URL` (por exemplo, `https://api.exemplo.com`). Os próximos APKs já saem com ela.
- **Sem `ANDROID_API_URL`:** o APK da CI já aponta para `https://estantegil.vercel.app`, que repassa `/api` para a API. Só um build local sem `VITE_API_URL` mostra a caixa **Servidor da biblioteca**. Para testar na rede local, suba o `compose` no computador e informe `http://<IP do computador>:8080`.

A API precisa aceitar a origem do app. No `.env` do servidor, use `CORS_ALLOWED_ORIGINS=http://localhost`.

### Testar no celular pela rede Wi-Fi

Com o computador e o celular na mesma rede e o `compose` rodando:

1. No `.env`, defina `WEB_BIND=0.0.0.0` e `CORS_ALLOWED_ORIGINS=http://localhost`. Deixe `DEMO_RESET_TOKEN` vazio.
2. `docker compose up -d` para aplicar.
3. Descubra o IP do computador (por exemplo, `hostname -I`) e, se houver firewall, libere a porta 8080 na rede local.
4. No app, em **Servidor da biblioteca**, informe `http://<IP do computador>:8080`.

Isso expõe o app, com a senha de demonstração, a todos da rede. Faça só o teste e depois volte `WEB_BIND` para `127.0.0.1`.

O build de debug aceita HTTP para facilitar o teste na rede local. O build de release só aceita HTTPS.

## Barras do sistema

O app ocupa a tela inteira, e o Capacitor informa a altura da barra de status e da barra de gestos como `--safe-area-inset-top` e `--safe-area-inset-bottom`. A interface reserva esse espaço (`--safe-top` e `--safe-bottom`, em `tokens.css`) no cabeçalho, na tela de entrada, nos diálogos e na navegação inferior. Os ícones da barra de status ficam escuros mesmo com o aparelho no modo escuro (`SystemBars.style` em `capacitor.config.ts`).

Dois testes de navegador (`barras do sistema`) simulam essas barras e falham se algum texto, botão ou imagem de qualquer tela ficar por baixo delas.

## Câmera

A leitura do QR usa a câmera pelo próprio WebView, com a permissão `CAMERA` declarada como opcional. Se a pessoa negar o acesso, o leitor explica isso e oferece o código manual. Ler o QR só localiza a reserva: a entrega continua sendo confirmada pela equipe.

## Gerar localmente

Requer JDK 21 e Android SDK (Android Studio instala os dois).

```bash
cd apps/web
npm ci
VITE_API_URL=https://api.exemplo.com npm run android:apk
```

O APK sai em `android/app/build/outputs/apk/debug/app-debug.apk`.

## Pendente

- **Assinatura de release:** precisa de uma keystore criada e guardada por vocês, fora do repositório, e configurada como segredo da CI.
- **Sessão:** o token fica no `sessionStorage` do WebView e some quando o app é fechado. Para manter a sessão, o próximo passo é o armazenamento seguro do Android.
- **Aparelho real:** os testes rodam em navegador com tamanho de Android e câmera simulada. O APK foi compilado na CI, mas ainda não foi testado num aparelho.

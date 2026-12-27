# Versões, releases e Packages

## O papel de cada um

| Recurso | Conteúdo |
| --- | --- |
| Commits | Mudanças pequenas e revisáveis no código |
| Tag Git | Referência imutável de uma versão, como `v0.1.0-alpha.1` |
| GitHub Release | Notas e arquivos prontos para download |
| GitHub Packages / GHCR | Imagens de container que podem ser baixadas com Docker |

O repositório é público. O Package `ghcr.io/erickgustavo2025/estantegil-web` continua privado e vinculado ao repositório EstanteGil. O workflow deste repositório tem acesso Write ao Package; o uso continua limitado pelas permissões `packages: write` do job e pela disponibilidade do Actions. A API tem um Package próprio, `ghcr.io/erickgustavo2025/estantegil-api`, também privado; é dele que o Render puxa a imagem. APKs serão anexos de release, nunca arquivos no histórico Git. Não publicar o frontend em npm: ele é uma aplicação, não uma biblioteca reutilizável.

## Primeira publicação verificada

- Versão: `0.1.0-alpha.1`.
- Commit da imagem: `fc8ec0aab3d2c92fd425277144333985b15037cc`.
- Tags: `0.1.0-alpha.1` e `sha-fc8ec0aab3d2`; nenhuma tag `latest` publicada.
- Digest no GHCR: `sha256:960954a3884180cc5b67f83035f520db68d97d202d7112460eb668091aaf31c8`.
- Download autenticado do registry e execução da imagem verificados com o script de smoke test.
- [Página do Package](https://github.com/erickgustavo2025/estantegil/pkgs/container/estantegil-web).

O Package é privado. Antes de baixar com Docker, é preciso autenticar o cliente no GHCR com uma credencial autorizada; estar logado no navegador não autentica o Docker. Nenhum token acompanha a imagem ou os arquivos da release.

## Política de versões

- Versão do frontend, lockfile, tag e imagem devem coincidir.
- `0.1.0-alpha.1` identifica a primeira prévia; `alpha.2` pode identificar a próxima evolução antes da primeira versão estável.
- Imagens recebem a versão completa e `sha-<12 caracteres do commit>`.
- Uma pré-release não publica `latest`.
- Não mover tags publicadas ou substituir arquivos de uma versão. Correções geram uma nova versão.
- As notas em `docs/releases/v<versão>.md` descrevem recursos reais e limites.

## Distribuição local

```bash
docker compose up --build -d
```

Abra http://localhost:8080. Para encerrar: `docker compose down`.

O build usa imagens base fixadas por digest. O Nginx roda sem root e suporta filesystem somente leitura com `/tmp` temporário. `/version.json` informa a versão, o commit e a natureza demonstrativa do build. No Compose de desenvolvimento os valores são `dev` e `unknown`; releases recebem os valores reais.

## Publicação automática

1. Atualize a versão: `npm --prefix apps/web version 0.1.0-alpha.2 --no-git-tag-version`.
2. Atualize CHANGELOG e crie `docs/releases/v0.1.0-alpha.2.md`.
3. Faça commit e push para `main`.
4. Crie e envie uma tag anotada correspondente.
5. O workflow `Release e Package` reutiliza a CI; só publica depois de todas as verificações passarem.
6. O job usa `GITHUB_TOKEN` com `contents: write` e `packages: write`, sem PAT no código ou nos secrets do projeto.

Se a release já existir, a automação preserva seus anexos. A publicação da imagem continua sujeita às permissões e aos recursos da conta.

## Alternativa manual

Quando o Actions não puder iniciar, o mantenedor pode verificar e gerar os mesmos tipos de artefatos localmente. A execução local deve ser informada nas notas; não apresentar uma execução de CI bloqueada como aprovada.

```bash
npm --prefix apps/web ci
npx --prefix apps/web playwright install chromium
bash scripts/verify.sh
# Árvore limpa e versão já commitada:
bash scripts/build-release.sh 0.1.0-alpha.1
bash scripts/publish-package.sh 0.1.0-alpha.1
```

O script de build não publica nada. Os arquivos ficam em `.local/releases/v<versão>/`, ignorados pelo Git. A imagem de distribuição pode ser anexada à release mesmo se o GHCR estiver indisponível.

Depois das verificações, criar a tag anotada e a release com notas e os arquivos preparados. A release inicial é marcada `prerelease`, sem promover `latest`.

O script de publicação confere o commit da imagem e usa credencial do `gh` somente via stdin, em configuração Docker temporária. GHCR exige permissão de Packages; para publicação local, o login deve ser compatível com o registry. Não colar tokens em commits, terminal compartilhado, README ou chat. Não imprimir `gh auth token` diretamente.

## Referências

- [Publicação de imagens pelo GitHub Actions](https://docs.github.com/en/actions/tutorials/publish-packages/publish-docker-images)
- [Container registry e autenticação](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)

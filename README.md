<div align="center">
  <img src="apps/web/public/brand/estantegil.png" alt="EstanteGil" width="220" />
  <h1>EstanteGil</h1>
  <p>A biblioteca da escola, da descoberta à devolução.</p>
  <p><strong>Java · Hibernate · PostgreSQL · React · Android</strong></p>
  <p><a href="https://github.com/erickgustavo2025/estantegil/actions/workflows/ci.yml"><img src="https://github.com/erickgustavo2025/estantegil/actions/workflows/ci.yml/badge.svg" alt="Verificações automatizadas" /></a></p>
</div>

Protótipo acadêmico de uma biblioteca escolar para a ETE Adv. José David Gil Rodrigues. Alunos descobrem livros e acompanham reservas; monitoria e biblioteca organizam retiradas, devoluções e avisos.

> **Primeira entrega: prévia interativa.** O frontend já permite percorrer catálogo, reserva, retirada e devolução com dados fictícios em memória. Recarregar reinicia a demonstração. Ainda não há autenticação, persistência Java/Hibernate, leitura de câmera ou APK. As tecnologias no cabeçalho representam a arquitetura alvo.

## Uma história, dois lados

O aluno encontra um livro, reserva uma cópia disponível e recebe um QR code. A equipe confere a reserva e confirma a entrega presencial. Só então o empréstimo começa. Na devolução, o exemplar volta a ficar disponível se estiver em boas condições.

O QR code tem alternativa manual. A leitura nunca confirma uma entrega automaticamente.

## Escopo

| Recurso | Situação |
| --- | --- |
| Identidade visual | Proposta aprovada |
| Primeiro acesso por matrícula e nascimento | Planejado |
| Login por e-mail e senha | Planejado |
| Catálogo, busca e categorias | Navegável na prévia |
| Reserva e comprovante com QR | Funcionam em memória |
| Retirada manual e devolução | Funcionam em memória |
| Cancelamento e exemplar danificado | Funcionam em memória |
| Leitura pela câmera | Pendente de integração Android |
| Avisos da monitoria | Mural ilustrativo; publicação pendente |
| APK Android | Planejado |
| Renovação, fila e relatórios | Evolução futura |

## Organização

```text
apps/
  api/             API Java, regras de negócio e persistência Hibernate
  web/
    public/        Marca e capas ilustrativas
    src/
      components/  Componentes e diálogos compartilhados
      domain/      Tipos, catálogo fictício e regras da demonstração
      features/    Catálogo, estante, atendimento e mural
      lib/         Formatação de texto e datas
      state/       Estado e navegação da demonstração
      styles/      Tokens e estilos responsivos
    tests/         Fluxos reproduzíveis no navegador
docs/              Decisões, arquitetura e instruções
scripts/           Rotinas reproduzíveis do projeto
.github/workflows/ Verificações automatizadas
```

O projeto anterior em Node.js não foi copiado para este repositório. O backend será Java para cumprir o requisito acadêmico.

## Rodar a prévia

**Requisito:** Node.js 22.12 ou superior. A CI usa Node.js 24.

```bash
git clone https://github.com/erickgustavo2025/estantegil.git
cd estantegil/apps/web
npm ci
npm run dev
```

Abra `http://localhost:5173`. O repositório é privado e o clone exige acesso à conta.

Não é necessário configurar `.env`, banco ou credenciais nesta etapa. Fontes e imagens estão incluídas no projeto; depois de instalar as dependências, a prévia não depende de serviços externos.

### Experimentar o percurso

1. Abra **Dom Casmurro** no catálogo e escolha **Reservar livro**.
2. Confira o QR e anote o código da reserva.
3. Feche o comprovante e selecione **Ver como equipe**, na faixa da demonstração.
4. Digite o código, confira o registro e clique em **Confirmar retirada**.
5. Na aba **Devoluções**, abra o empréstimo e registre o retorno.
6. Use **Ver como aluno** para conferir a disponibilidade atualizada.

A troca de visão é uma ferramenta explícita da prévia, não uma implementação de autorização. O QR é gerado a partir do código demonstrativo; a leitura pela câmera está identificada como indisponível. A API deverá repetir todas as validações no servidor.

## Verificar

Na pasta `apps/web`:

```bash
npm run format:check
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Os testes cobrem limites, expiração, bloqueio de cópias, cancelamento, repetição de confirmação, devolução com danos e o percurso no navegador em desktop e dimensão de Android. A simulação de tela móvel não substitui o teste do APK em aparelho real.

Para visualizar o build de produção: `npm run preview`. As verificações também são executadas no GitHub Actions em pushes para `main` e pull requests.

## Releases e Packages

As prévias usam versões como `v0.1.0-alpha.1`. Cada release reúne notas, o site compilado, uma imagem Docker carregável e checksums SHA-256. A imagem no GHCR usa a mesma versão; pré-releases não alteram `latest`.

- [Releases e downloads](https://github.com/erickgustavo2025/estantegil/releases)
- [Package privado: estantegil-web](https://github.com/erickgustavo2025/estantegil/pkgs/container/estantegil-web)
- [Política e processo de publicação](docs/RELEASES.md)
- [Histórico de versões](CHANGELOG.md)

Também é possível compilar e executar a prévia com `docker compose up --build -d`, abrindo `http://localhost:8080`. A API e o APK serão distribuídos quando estiverem implementados.

## Desenvolvimento responsável

- Dados demonstrativos serão fictícios e separados da operação real.
- Segredos, arquivos `.env`, APKs, bancos locais e relatórios de testes não entram no Git.
- Exemplos de configuração usam valores ilustrativos, sem credenciais reais.
- Testes automatizados reproduzíveis fazem parte do código; resultados e experimentos locais ficam ignorados.
- Commits pequenos usam prefixos como `feat`, `fix`, `docs` e `chore`.
- A documentação distingue recursos funcionais, demonstrações e próximos passos.

## Documentação

- [Produto e regras](docs/PRODUTO.md)
- [Decisões de segurança](docs/SEGURANCA.md)
- [Identidade visual](DESIGN.md)
- [Contrato de experiência](UX-CONTRACT.md)
- [Arquitetura](docs/ARQUITETURA.md)
- [Assets e créditos](docs/ASSETS.md)

## Próxima etapa

Implementar a API Java/Hibernate, conectar o primeiro acesso solicitado e persistir o fluxo de circulação. Em seguida, integrar câmera, preparar o APK Android e publicar a API com HTTPS em endereço fornecido pelo provedor.

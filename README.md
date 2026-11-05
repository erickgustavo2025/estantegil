<div align="center">
  <img src="apps/web/public/brand/estantegil.png" alt="EstanteGil" width="220" />
  <h1>EstanteGil</h1>
  <p>A biblioteca da escola, da descoberta à devolução.</p>
  <p><strong>Java · Hibernate · PostgreSQL · React · Android</strong></p>
  <p><a href="https://github.com/erickgustavo2025/estantegil/actions/workflows/ci.yml"><img src="https://github.com/erickgustavo2025/estantegil/actions/workflows/ci.yml/badge.svg" alt="Verificações automatizadas" /></a></p>
</div>

Protótipo acadêmico de uma biblioteca escolar para a ETE Adv. José David Gil Rodrigues. Alunos descobrem livros e acompanham reservas; monitoria e biblioteca organizam retiradas, devoluções e avisos.

> **Prévia com backend real.** O frontend conversa com uma API Java (Spring, Hibernate e PostgreSQL) que guarda contas, sessões, acervo, reservas e empréstimos. Os dados do acervo e das pessoas são fictícios. Ainda não há leitura de câmera, APK, envio de e-mail nem hospedagem pública da API.

## Uma história, dois lados

O aluno encontra um livro, reserva uma cópia disponível e recebe um QR code. A equipe confere a reserva e confirma a entrega presencial. Só então o empréstimo começa. Na devolução, o exemplar volta a ficar disponível se estiver em boas condições.

O QR code tem alternativa manual. A leitura nunca confirma uma entrega automaticamente.

## Escopo

| Recurso | Situação |
| --- | --- |
| Identidade visual | Proposta aprovada |
| Primeiro acesso por matrícula e nascimento | Funciona na API, com limite de tentativas |
| Login por e-mail e senha | Funciona na API; senha com BCrypt e sessão revogável |
| Recuperação de senha | Por matrícula e nascimento; por e-mail quando houver envio |
| Papéis aluno e equipe | Conferidos no servidor em cada requisição |
| Catálogo, busca e categorias | Funciona, com disponibilidade vinda do banco |
| Reserva e comprovante com QR | Funcionam e persistem no PostgreSQL |
| Retirada manual e devolução | Funcionam e persistem; só a equipe confirma |
| Cancelamento e exemplar danificado | Funcionam e persistem |
| Leitura pela câmera | Pendente de integração Android |
| Avisos da monitoria | Mural ilustrativo; publicação pendente |
| APK Android | Planejado |
| Renovação, fila e relatórios | Evolução futura |

## Organização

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

O projeto anterior em Node.js não foi copiado para este repositório. O backend é Java para cumprir o requisito acadêmico.

## Rodar a prévia

**Requisitos:** Node.js 22.12 ou superior (a CI usa 24) e Docker. A API, o Maven, o Java e o PostgreSQL rodam em contêineres, sem instalar nada no sistema.

```bash
git clone https://github.com/erickgustavo2025/estantegil.git
cd estantegil
scripts/api-dev.sh          # terminal 1: PostgreSQL + API em http://127.0.0.1:8081
cd apps/web && npm ci
npm run dev                 # terminal 2: abra http://localhost:5173
```

A primeira subida baixa as imagens e as dependências do Maven e leva alguns minutos. O servidor de desenvolvimento do front encaminha `/api` para a API. Para parar: `Ctrl+C` no terminal 1, ou `scripts/api-dev.sh stop`. O repositório é privado e o clone exige acesso à conta.

### Dados de teste

O perfil de demonstração cria dados **fictícios**. Eles não aparecem na tela do aplicativo e valem só para essa demonstração:

| Quem | Como entrar |
| --- | --- |
| Marina Oliveira (aluna) | Primeiro acesso com matrícula `20260001` e nascimento `14/03/2009` |
| Luiza Santos (aluna) | Primeiro acesso com matrícula `20260002` e nascimento `02/08/2009` |
| Equipe da biblioteca | E-mail `equipe@estantegil.test` e senha `biblioteca-demo-26` |

A senha da equipe vem de `apps/api/src/main/resources/application-demo.yml`. As alunas ainda não têm conta, para que o primeiro acesso possa ser testado.

### Experimentar o percurso

1. Como aluna, use **Primeiro acesso**, confirme os dados e crie e-mail e senha.
2. Abra **Dom Casmurro** no catálogo e escolha **Reservar livro**.
3. Confira o QR e anote o código da reserva.
4. Toque em **Sair** e entre com a conta da equipe.
5. Digite o código, confira o registro e clique em **Confirmar retirada**.
6. Na aba **Devoluções**, abra o empréstimo e registre o retorno.
7. Saia e entre de novo como aluna para conferir a disponibilidade atualizada.

Tudo fica no PostgreSQL: recarregar a página mantém a sessão (enquanto a aba estiver aberta) e os dados. O QR é gerado a partir do código da reserva; a leitura pela câmera está identificada como indisponível e nunca confirma uma entrega sozinha.

## Verificar

API (compila e testa com um PostgreSQL descartável em contêiner):

```bash
scripts/api-verify.sh
```

Frontend, na pasta `apps/web`:

```bash
npm run format:check
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e        # sobe a API de demonstração sozinho (precisa de Docker)
```

Os testes da API cobrem primeiro acesso, limite de tentativas, sessões, papéis, limite de livros, expiração de reservas, bloqueio de cópias, devolução com danos e corridas concorrentes pela mesma cópia. Os testes de navegador percorrem o fluxo completo contra a API e o banco reais, em desktop e dimensão de Android, e reiniciam os dados a cada teste. A simulação de tela móvel não substitui o teste do APK em aparelho real.

Para visualizar o build de produção do front: `npm run preview`. As verificações também rodam no GitHub Actions em pushes para `main` e pull requests.

## Releases e Packages

As prévias usam versões como `v0.1.0-alpha.1`. Cada release reúne notas, o site compilado, uma imagem Docker carregável e checksums SHA-256. A imagem no GHCR usa a mesma versão; pré-releases não alteram `latest`.

- [Releases e downloads](https://github.com/erickgustavo2025/estantegil/releases)
- [Package privado: estantegil-web](https://github.com/erickgustavo2025/estantegil/pkgs/container/estantegil-web)
- [Política e processo de publicação](docs/RELEASES.md)
- [Histórico de versões](CHANGELOG.md)

A imagem Docker publicada contém só o frontend. Desde que o login passou a usar a API, ela precisa de uma API acessível em `/api`, e a imagem da API e o `compose` completo ainda não existem: ficam para a etapa de publicação.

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

Preparar o APK Android (Capacitor) com leitura de QR pela câmera, empacotar a API em imagem Docker com um `compose` completo e publicá-la com HTTPS em endereço fornecido pelo provedor. Depois: envio de e-mail para a recuperação de senha, cadastro de acervo e publicação real de avisos.

<div align="center">
  <img src="apps/web/public/brand/estantegil.png" alt="EstanteGil" width="220" />
  <h1>EstanteGil</h1>
  <p>A biblioteca da escola, da descoberta à devolução.</p>
  <p><strong>Java · Hibernate · PostgreSQL · React · Android</strong></p>
</div>

Protótipo acadêmico de uma biblioteca escolar para a ETE Adv. José David Gil Rodrigues. Alunos descobrem livros e acompanham reservas; monitoria e biblioteca organizam retiradas, devoluções e avisos.

> **Em desenvolvimento.** Este repositório começa pela estrutura e pelos contratos do produto. Os recursos descritos abaixo são o escopo aprovado; a tabela será atualizada conforme a implementação for verificada. Não utiliza dados reais de alunos.

## Uma história, dois lados

O aluno encontra um livro, reserva uma cópia disponível e recebe um QR code. A equipe confere a reserva e confirma a entrega presencial. Só então o empréstimo começa. Na devolução, o exemplar volta a ficar disponível se estiver em boas condições.

O QR code tem alternativa manual. A leitura nunca confirma uma entrega automaticamente.

## Escopo

| Recurso | Situação |
| --- | --- |
| Identidade visual | Proposta aprovada |
| Primeiro acesso por matrícula e nascimento | Planejado |
| Login por e-mail e senha | Planejado |
| Catálogo e busca | Planejado |
| Reserva e comprovante com QR | Planejado |
| Retirada e devolução | Planejado |
| Avisos da monitoria | Planejado |
| APK Android | Planejado |
| Renovação, fila e relatórios | Evolução futura |

## Organização

```text
apps/
  api/             API Java, regras de negócio e persistência Hibernate
  web/             React, componentes compartilhados e projeto Android
docs/              Decisões, arquitetura e instruções
scripts/           Rotinas reproduzíveis do projeto
.github/workflows/ Verificações automatizadas
```

O projeto anterior em Node.js não foi copiado para este repositório. O backend será Java para cumprir o requisito acadêmico.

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

As instruções de execução serão adicionadas junto dos primeiros serviços executáveis.

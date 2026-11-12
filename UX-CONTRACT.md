# Contrato de experiência

Identidade: [DESIGN.md](DESIGN.md). Regras: [PRODUTO.md](docs/PRODUTO.md).

## Escopo da primeira prévia

Navegação e ações usam a API, com alunos e acervo fictícios. Não há faixa de aviso fixa no topo; o README e o perfil `demo` da API deixam claro que os dados são fictícios. O papel (aluno ou equipe) vem da conta que entrou; não existe atalho para trocar de papel. Não enviar dados a serviço externo. Nenhum estado simulado deve ser apresentado como operação persistida.

## Canonical UI Map

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
| --- | --- | --- | --- | --- |
| Form | `features/service/ServicePage.tsx`, campo de código | UX-CONTRACT.md | texto | teste de interação |
| Scrollbar | `styles/global.css` | DESIGN.md | global | inspeção CSS |
| Toast | `components/ui.tsx` Feedback | UX-CONTRACT.md | status, erro | live region |
| CRUD | `domain/demo.ts` e App | docs/PRODUTO.md | reserva, retirada, devolução | testes de domínio e fluxo |
| Date | `lib/format.ts` | UX-CONTRACT.md | exibição pt-BR | teste |
| Select/Listbox | nenhum; escolhas usam botões com `aria-pressed` (categoria, tipo de aviso) | UX-CONTRACT.md | botões | teste de interação |

## Contratos

- Reserva: detalhes → confirmar → comprovante; cópia disponível fica bloqueada em memória.
- Retirada: localizar → conferir → confirmar; emitir empréstimo uma vez.
- Devolução: abrir empréstimo → confirmar → retornar à lista com feedback.
- Cancelamento: diálogo cita livro e consequência; reserva volta a liberar a cópia.
- Mutação falha: preservar contexto e informar correção; não navegar para sucesso.
- QR contém apenas o código da reserva. O leitor usa a câmera (site em HTTPS ou localhost, e app Android), aceita só códigos `EG-` e abre o registro para conferência; a entrega continua exigindo confirmação. Câmera negada ou ausente leva ao código manual.
- Navegação de volta preserva consulta de catálogo. Busca é local nesta fase; não há requisições concorrentes. Consulta em memória não é compartilhável; escolha explícita para prévia.
- Datas em pt-BR, timezone America/Recife. Datas de calendário não devem mudar por conversão UTC.
- Botão acionável sem `div` clicável. Teclado, foco, Escape, rótulos e tamanho de toque fazem parte da definição de pronto.
- Categorias são botões com `aria-pressed`; não há select customizado.
- Entrada: sem sessão só aparecem as telas de acesso (login, primeiro acesso, cadastro e recuperação). Aluno vê catálogo e estante; equipe vê atendimento e acervo. As telas protegidas não são renderizadas para o outro papel, e a API recusa as rotas do outro papel.
- Primeiro acesso: matrícula e data de nascimento (comparadas como texto de calendário, sem fuso) levam ao cadastro de e-mail e senha de 8 a 72 caracteres. Erros de identidade e de login usam mensagem genérica; após 5 falhas o acesso é bloqueado por 15 minutos.
- Recuperação: repete matrícula e nascimento e define nova senha, encerrando as sessões antigas. A versão real deve enviar um link temporário por e-mail.
- Pessoas (bibliotecária): importar é conferir e depois importar; o botão de importar só habilita sem erros e com mudanças. Erros citam a linha. Desativar e reativar sempre passam por um diálogo que explica a consequência. O convite mostra o link, diz se foi por e-mail e quanto tempo vale.
- Enquanto uma ação está em andamento, o botão fica desabilitado; erros do servidor aparecem no diálogo ou no campo, sem navegar para sucesso.
- A equipe não faz primeiro acesso: as contas são criadas pela escola.
- Nenhuma tela exibe credenciais ou dados de teste; eles ficam no README e no perfil `demo` da API. O token de sessão fica em `sessionStorage`; falha de rede ou sessão expirada mostram mensagem clara e voltam ao login quando necessário.

## Verificação

Typecheck, testes das transições e build. Browser em 390px e desktop; abrir detalhes, reservar, cancelar, confirmar retirada por código, devolver, buscar sem resultados, navegar por teclado e testar estados vazios. Relatórios e screenshots ficam em diretórios ignorados.

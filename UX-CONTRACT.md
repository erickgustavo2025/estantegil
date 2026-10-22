# Contrato de experiência

Identidade: [DESIGN.md](DESIGN.md). Regras: [PRODUTO.md](docs/PRODUTO.md).

## Escopo da primeira prévia

Navegação e ações em memória com alunos fictícios. Banner persistente informa que alterações reiniciam ao recarregar. Troca de visão é ferramenta de demonstração, não autenticação. Não enviar dados a serviço externo. Nenhum estado simulado deve ser apresentado como operação persistida.

## Canonical UI Map

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
| --- | --- | --- | --- | --- |
| Form | `features/service/ServicePage.tsx`, campo de código | UX-CONTRACT.md | texto | teste de interação |
| Scrollbar | `styles/global.css` | DESIGN.md | global | inspeção CSS |
| Toast | `components/ui.tsx` Feedback | UX-CONTRACT.md | status, erro | live region |
| CRUD | `domain/demo.ts` e App | docs/PRODUTO.md | reserva, retirada, devolução | testes de domínio e fluxo |
| Date | `lib/format.ts` | UX-CONTRACT.md | exibição pt-BR | teste |
| Select/Listbox | nenhum na primeira prévia | UX-CONTRACT.md | não aplicável | não aplicável |

## Contratos

- Reserva: detalhes → confirmar → comprovante; cópia disponível fica bloqueada em memória.
- Retirada: localizar → conferir → confirmar; emitir empréstimo uma vez.
- Devolução: abrir empréstimo → confirmar → retornar à lista com feedback.
- Cancelamento: diálogo cita livro e consequência; reserva volta a liberar a cópia.
- Mutação falha: preservar contexto e informar correção; não navegar para sucesso.
- QR contém apenas identificador de demonstração. Scanner real só entra com integração Android; a prévia identifica a indisponibilidade e oferece código manual.
- Navegação de volta preserva consulta de catálogo. Busca é local nesta fase; não há requisições concorrentes. Consulta em memória não é compartilhável; escolha explícita para prévia.
- Datas em pt-BR, timezone America/Recife. Datas de calendário não devem mudar por conversão UTC.
- Botão acionável sem `div` clicável. Teclado, foco, Escape, rótulos e tamanho de toque fazem parte da definição de pronto.
- Categorias são botões com `aria-pressed`; não há select customizado.
- Primeiro acesso e recuperação de senha serão implementados junto da API; nenhuma tela da prévia coleta credenciais reais.

## Verificação

Typecheck, testes das transições e build. Browser em 390px e desktop; abrir detalhes, reservar, cancelar, confirmar retirada por código, devolver, buscar sem resultados, navegar por teclado e testar estados vazios. Relatórios e screenshots ficam em diretórios ignorados.

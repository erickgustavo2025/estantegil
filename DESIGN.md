---
version: alpha
name: EstanteGil
description: Uma estante escolar digital com descoberta visual e atendimento claro.
colors:
  primary: '#123C70'
  background: '#F7F9FC'
  surface: '#FFFFFF'
  ink: '#182B44'
  muted: '#5E6D80'
  border: '#DCE3EC'
  accent: '#FFCA37'
  success: '#13765A'
  danger: '#B3313C'
typography:
  sans:
    fontFamily: 'DM Sans, system-ui, sans-serif'
  display:
    fontFamily: 'Manrope, system-ui, sans-serif'
rounded:
  DEFAULT: '12px'
  sm: '8px'
  lg: '20px'
spacing:
  section-gap: '32px'
  page-max: '1184px'
components:
  button:
    rounded: '12px'
  dialog:
    rounded: '20px'
---

# EstanteGil

## Overview

Produto para estudantes, monitoria e bibliotecária de uma escola técnica brasileira. Português brasileiro; prioridade Android com apresentação espelhada em TV. O solicitante aprovou a marca: G como estante, azul, amarelo e verde. Essa referência fornecida e aprovada é a direção dominante.

Assinatura: lombadas e capas na descoberta; pequenos marcadores amarelos sinalizam a seleção da monitoria. Fundo claro e azul consistente deixam capas e informações legíveis. A marca escolar serve como identificação institucional discreta, sem reproduzir todos os seus efeitos na interface.

Referências de comportamento: [Libby, reservas](https://help.libbyapp.com/en-us/categories/holds.htm) para separar reserva e empréstimo; [GOV.UK, tarefas](https://design-system.service.gov.uk/patterns/) para ações e estados explícitos; [NN/g, relevância visual](https://www.nngroup.com/articles/aesthetic-minimalist-design/) para hierarquia. Pesquisa Refero tentou três direções e estava indisponível por assinatura; não há alegação de inspeção de telas Refero.

Fonte canônica de tokens executáveis: `apps/web/src/styles/tokens.css`. Este documento descreve os mesmos valores; alterações duráveis atualizam ambos. Fontes são empacotadas localmente com Fontsource, sem depender de Google Fonts no uso.

## Colors

Azul para identidade e ação principal; amarelo para curadoria e expressão da marca, nunca texto de baixo contraste sobre branco. Verde para disponibilidade/sucesso; vermelho para erro. Estados sempre incluem palavras e ícones. Tema inicial claro. Sem cores por botão. Gradientes ficam restritos ao destaque da monitoria: brilhos radiais suaves de azul e verde sobre `--primary-deep`; o restante da interface continua com cores sólidas.

## Typography

Manrope em títulos remete à geometria da marca; DM Sans em leitura e controles. Texto normal 15–16px; títulos 26–40px conforme largura. Números e códigos com alinhamento tabular; códigos usam monospace. Nomes de livros devem quebrar sem cortar informação essencial.

## Layout

Áreas do sistema: no app Android a interface ocupa a tela inteira, por baixo da barra de status e da barra de gestos. O que fica no topo (cabeçalho, tela de entrada, diálogos, saudação de carregamento) usa `--safe-top`, e o que fica embaixo (navegação, folha de detalhes, fim da página) usa `--safe-bottom`; ambos vêm de `--safe-area-inset-*` (Capacitor) ou `env()` e valem 0 no navegador comum. Todo elemento novo fixo ou colado a uma borda precisa respeitar esses valores. Os ícones da barra de status são sempre escuros, porque a interface é clara.

Celular: navegação inferior com rótulos, safe areas, busca grande, duas colunas de capas. Desktop: navegação superior e catálogo de quatro colunas, sem ampliar o celular artificialmente. Conteúdo até 1184px; margens 20px em celular e 40px em desktop. A gestão prioriza lista de solicitações, conferência e ação explícita.

## Elevation & Depth

Superfícies planas com divisores. Sombras vêm de tokens (`--shadow-soft`, `--shadow-book`, `--shadow-lift`) e ficam nas capas físicas, na busca, no destaque da monitoria, na navegação móvel e no diálogo. As capas têm brilho de lombada e sombra de contato para parecerem livros sobre a estante. Nada de cartões em torno de toda seção.

O catálogo abre com um destaque da monitoria: título, autor, a indicação em citação, uma ação "Conhecer" e capas em leque. O lembrete de devolução vem antes desse destaque. No celular, os detalhes do livro abrem como folha inferior com alça, capa grande no topo e ações fixas no rodapé; no desktop, como diálogo com a capa em painel lateral. A página atrás de um diálogo aberto não rola.

## Shapes

Controles 12px, painéis interativos 20px, capas 4px; chips compactos arredondados. As lombadas dos livros são um detalhe do domínio, não decoração repetida nas caixas.

## Components

Botões, campos, modal, estados e busca pertencem a componentes compartilhados. Ações mínimas de 44px; foco visível; ícones Lucide acompanhados de texto nas decisões. Diálogo nativo com `showModal` mantém fundo inerte, Escape e restauração de foco. Campos têm rótulo e erros associados. Busy não altera largura.

Busca oferece limpar, resultados vazios e contagem. Lista usa carregamento explícito se superar a página. Navegação usa botões com estado atual na prévia; URLs por tela quando houver roteamento definitivo. Carregamentos usam indicador com descrição. Feedback persistente nas confirmações; avisos usam `role=status`.

Scrollbar global com track, thumb, hover e forced-colors. Movimento curto (160–350ms, curva `--ease-out`) para feedback, elevação das capas e abertura de diálogos e folhas; respeitar reduced-motion. Sem animação de entrada que atrase controles. Texto da interface com no mínimo 10px, inclusive rótulos e selos. Conteúdo: "Reservar livro", "Confirmar retirada", "Registrar devolução"; sem termos de implementação no percurso principal.

## Do's and Don'ts

- Mostrar primeiro o que o aluno pode fazer e o que a equipe precisa atender.
- Manter um livro por obra e estado interno por exemplar.
- Não manter faixas fixas no topo: o topo é do cabeçalho. Nada de texto de ambiente ("prévia", "demo") na interface.
- Não fingir persistência, autenticação ou leitura de câmera na demonstração.
- Não usar carrossel automático, estatísticas decorativas ou grade de cards administrativos no catálogo.

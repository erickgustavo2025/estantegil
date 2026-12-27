# Segurança e limites do protótipo

## Estado atual

Já implementado na API:

- Senhas com BCrypt (custo 12), tamanho entre 8 e 72 caracteres, nunca registradas em log.
- Sessão por token aleatório de 256 bits; só o hash SHA-256 fica no banco; expira em 7 dias, é revogada no logout e em toda troca de senha.
- Autorização por papel no servidor; rotas da equipe respondem 403 a alunos; consultas do aluno são filtradas pela conta autenticada.
- Limite de tentativas por matrícula e por e-mail (5 falhas, bloqueio de 15 minutos), gravado em transação própria. Mensagens genéricas para dado errado ou e-mail inexistente, com hash descartável para igualar o tempo de resposta.
- Códigos de reserva aleatórios (8 caracteres, 32 símbolos), de uso restrito ao estado da reserva.
- Disponibilidade e limites dentro de transações, com índices únicos parciais como última barreira.
- Recuperação de senha por link: token aleatório de 256 bits, guardado só como hash, válido por 30 minutos e uma única vez. Um link novo cancela os anteriores; usar o link encerra todas as sessões. O link nunca é registrado em log.
- Gestão do acervo, das pessoas e da equipe só para a bibliotecária; monitoria e alunos recebem 403.
- Conta desativada perde as sessões na hora e não entra por login, primeiro acesso nem recuperação. O aviso de desativação só aparece depois da senha certa. A bibliotecária não desativa a si mesma nem a última bibliotecária ativa.
- Contas da equipe nascem sem senha utilizável e recebem um convite de uso único, válido por 72 horas. Sem SMTP, o link vai só para a bibliotecária, que o entrega.
- A importação de alunos não devolve nem registra dados pessoais nos erros, e a listagem nunca mostra a data de nascimento.
- Contêineres sem root, com sistema de arquivos somente leitura e sem capacidades extras; o banco não publica portas.
- APK de release só aceita HTTPS; o de debug libera HTTP para testes na rede local. Backup do app desligado.
- O link de senha sai da barra de endereço assim que a página abre. Se outra conta estiver aberta no aparelho, a tela avisa e ela sai depois da troca.
- Sessão recusada pelo servidor apaga os dados da tela e volta para a entrada; queda de rede não encerra a sessão.
- Parâmetro ausente e caractere nulo são recusados com 400 antes de chegar ao banco.
- A CI reprova alertas nas dependências que vão para o site, e o Dependabot propõe atualizações toda semana.
- CORS fechado por padrão; erros sem detalhes internos; `GET /actuator/health` é o único endpoint de gestão exposto.

Limitações conhecidas, a tratar antes de uso real:

- O limite de tentativas é por matrícula e por e-mail, não por IP: não impede quem testa muitas matrículas diferentes.
- A recuperação por matrícula e nascimento continua disponível como alternativa ao link por e-mail e é tão fraca quanto o primeiro acesso. Se a escola tiver SMTP, vale desligá-la.
- Quem pede o link recebe sempre a mesma resposta, mas o tempo de resposta pode ser um pouco maior quando a conta existe (há envio de e-mail).
- O front guarda o token em `sessionStorage` (some ao fechar a aba ou o app). Isso o deixa legível por scripts da própria página; o app Android deve passar a usar o armazenamento seguro do sistema.
- O site (Vercel), a API (Render) e o banco (Neon) usam HTTPS/TLS nos planos grátis. O projeto ainda não tem rotina própria de backup nem teste de restauração do banco.
- As contas e o acervo do perfil `demo` são fictícios, com a senha da equipe versionada em `application-demo.yml`. Esse perfil não pode rodar em produção.

## Primeiro acesso

Por decisão explícita do solicitante, matrícula e nascimento habilitam o cadastro de e-mail e senha. Esses dados podem ser conhecidos por terceiros; o fluxo não comprova identidade forte e pode permitir apropriação de um cadastro ainda não ativado. Limite de tentativas e erros genéricos reduzem abuso, mas não eliminam essa limitação.

Usar somente alunos fictícios até uma avaliação institucional do cadastro e da proteção de dados (LGPD: são dados de menores). A importação por CSV existe para essa etapa, mas a lista real só deve entrar com a aprovação da escola. Não publicar lista real de alunos, nascimentos ou exportações no repositório.

## Requisitos de implementação (referência)

- Senhas com hash adaptativo; nunca armazenar senha em texto.
- Token de sessão aleatório e revogável; sem segredo embutido no APK.
- Autorização no servidor e consultas privadas vinculadas ao usuário autenticado.
- Tokens QR aleatórios, verificados no backend e inutilizados pela transição da reserva.
- Recuperação de senha por token de uso único e prazo limitado; resposta genérica.
- Não registrar corpo de requisições de autenticação ou tokens em logs.
- HTTPS na publicação; banco não exposto publicamente.
- Operações de disponibilidade dentro de transações.

## Referências

- https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html

Este documento registra decisões e requisitos; não é certificação de segurança.

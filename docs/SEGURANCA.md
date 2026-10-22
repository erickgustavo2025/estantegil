# Segurança e limites do protótipo

## Primeiro acesso

Por decisão explícita do solicitante, matrícula e nascimento habilitam o cadastro de e-mail e senha. Esses dados podem ser conhecidos por terceiros; o fluxo não comprova identidade forte e pode permitir apropriação de um cadastro ainda não ativado. Limite de tentativas e erros genéricos reduzem abuso, mas não eliminam essa limitação.

Usar somente alunos fictícios até uma avaliação institucional do cadastro e da proteção de dados. Não publicar lista real de alunos, nascimentos ou exportações no repositório.

## Requisitos de implementação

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

# Produto

## Contexto

EstanteGil é um protótipo acadêmico para uma biblioteca escolar. A operação atual e as regras reais de empréstimo ainda não foram validadas com a escola. O sistema demonstra uma proposta, não uma implantação institucional aprovada.

## Decisões do solicitante

- Android instalável por APK, com React e Capacitor; acesso web aproveita a mesma interface.
- Backend Java, Hibernate e PostgreSQL.
- Primeiro acesso: matrícula e nascimento conferidos em cadastro prévio; popup pede e-mail e senha; acessos seguintes usam e-mail e senha. Não acrescentar código de ativação nem aprovação presencial.
- Perfis: aluno, monitoria e bibliotecária. Monitoria pode publicar avisos e atender retiradas/devoluções. Gestão de acervo restrita à bibliotecária.
- Reserva com QR code, código manual e busca assistida. Equipe confirma retirada explicitamente.
- Uma obra aparece uma vez no catálogo. Exemplares danificados não contam como disponíveis e permanecem no histórico interno.
- Marca EstanteGil aprovada pelo solicitante.

## Parâmetros demonstrativos

Até dois empréstimos/reservas ativos por aluno, empréstimo de sete dias corridos e reserva de 24 horas. Parâmetros configuráveis; não representam política confirmada da escola. Fila e renovação ficam fora do primeiro fluxo funcional.

## Invariantes

- Reserva bloqueia um exemplar apto; disputa concorrente não pode alocar a mesma cópia duas vezes.
- Reserva pode ser retirada, cancelada ou expirar. Empréstimo só inicia na confirmação presencial.
- QR code não contém dados pessoais e não substitui a conferência do aluno.
- Repetir uma confirmação não cria outro empréstimo.
- Aluno consulta somente seus registros privados.
- Danos na devolução impedem nova oferta do exemplar.
- O servidor é a autoridade para permissões, estado e disponibilidade.

## Próximas entregas

1. Catálogo, reserva e atendimento com identidade aprovada.
2. Persistência, autenticação e fluxo completo verificados.
3. APK e publicação HTTPS em endereço do provedor.
4. Oito slides: capa, seis de conteúdo e encerramento; duas pessoas apresentam.

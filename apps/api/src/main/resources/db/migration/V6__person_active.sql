-- Contas podem ser desativadas (aluno que saiu da escola, monitor que encerrou a monitoria).
-- O histórico continua no banco; a pessoa só deixa de entrar.
ALTER TABLE persons ADD COLUMN active boolean NOT NULL DEFAULT true;

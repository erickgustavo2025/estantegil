-- Reserva que a biblioteca precisou cancelar porque o exemplar foi retirado de circulação.
-- O aluno vê o aviso em Minha estante.
ALTER TABLE circulation ADD COLUMN canceled_by_library boolean NOT NULL DEFAULT false;

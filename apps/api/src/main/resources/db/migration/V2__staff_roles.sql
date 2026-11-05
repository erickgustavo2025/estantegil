-- A equipe passa a ter dois perfis: monitoria (atendimento e avisos) e bibliotecária (também acervo).
ALTER TABLE persons DROP CONSTRAINT persons_role_check;
ALTER TABLE persons DROP CONSTRAINT persons_check;
UPDATE persons SET role = 'LIBRARIAN' WHERE role = 'STAFF';
ALTER TABLE persons ADD CONSTRAINT persons_role_check
    CHECK (role IN ('STUDENT', 'MONITOR', 'LIBRARIAN'));
ALTER TABLE persons ADD CONSTRAINT persons_student_identity_check
    CHECK (role <> 'STUDENT' OR (registration IS NOT NULL AND birth_date IS NOT NULL));

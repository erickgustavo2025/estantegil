ALTER TABLE password_reset_tokens ADD COLUMN invitation boolean NOT NULL DEFAULT false;
ALTER TABLE accounts ADD COLUMN first_login_at timestamptz;

-- Convites anteriores tinham duração de 72 horas.
UPDATE password_reset_tokens
SET invitation = true
WHERE expires_at - created_at = interval '72 hours';

UPDATE accounts a SET first_login_at = s.first_login
FROM (SELECT account_id, min(created_at) AS first_login FROM sessions GROUP BY account_id) s
WHERE a.id = s.account_id;

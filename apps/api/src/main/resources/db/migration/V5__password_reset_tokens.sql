-- Links de recuperação de senha: só o hash do token fica guardado, com prazo e uso único.
CREATE TABLE password_reset_tokens (
    token_hash  text PRIMARY KEY,
    account_id  uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    created_at  timestamptz NOT NULL,
    expires_at  timestamptz NOT NULL,
    used_at     timestamptz
);
CREATE INDEX password_reset_tokens_account_idx ON password_reset_tokens (account_id);

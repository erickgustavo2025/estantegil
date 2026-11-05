CREATE TABLE persons (
    id            uuid PRIMARY KEY,
    role          text NOT NULL CHECK (role IN ('STUDENT', 'STAFF')),
    full_name     text NOT NULL,
    detail        text NOT NULL,
    initials      text NOT NULL,
    registration  text UNIQUE,
    birth_date    date,
    CHECK (role = 'STAFF' OR (registration IS NOT NULL AND birth_date IS NOT NULL))
);

CREATE TABLE accounts (
    id             uuid PRIMARY KEY,
    person_id      uuid NOT NULL UNIQUE REFERENCES persons (id),
    email          text NOT NULL,
    password_hash  text NOT NULL,
    created_at     timestamptz NOT NULL
);
CREATE UNIQUE INDEX accounts_email_key ON accounts (lower(email));

CREATE TABLE sessions (
    token_hash  text PRIMARY KEY,
    account_id  uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    created_at  timestamptz NOT NULL,
    expires_at  timestamptz NOT NULL,
    revoked_at  timestamptz
);
CREATE INDEX sessions_account_idx ON sessions (account_id);

CREATE TABLE login_throttle (
    throttle_key  text PRIMARY KEY,
    failures      integer NOT NULL,
    locked_until  timestamptz
);

CREATE TABLE books (
    id                text PRIMARY KEY,
    title             text NOT NULL,
    author            text NOT NULL,
    category          text NOT NULL,
    description       text NOT NULL,
    publication_year  integer NOT NULL,
    pages             integer NOT NULL,
    cover             text NOT NULL,
    recommendation    text
);

CREATE TABLE copies (
    id         text PRIMARY KEY,
    book_id    text NOT NULL REFERENCES books (id),
    condition  text NOT NULL CHECK (condition IN ('GOOD', 'DAMAGED'))
);
CREATE INDEX copies_book_idx ON copies (book_id);

CREATE TABLE circulation (
    id          uuid PRIMARY KEY,
    code        text NOT NULL UNIQUE,
    student_id  uuid NOT NULL REFERENCES persons (id),
    copy_id     text NOT NULL REFERENCES copies (id),
    book_id     text NOT NULL REFERENCES books (id),
    state       text NOT NULL CHECK (state IN ('RESERVED', 'BORROWED', 'RETURNED', 'CANCELED', 'EXPIRED')),
    created_at  timestamptz NOT NULL,
    expires_at  timestamptz NOT NULL,
    due_at      timestamptz,
    closed_at   timestamptz
);
CREATE INDEX circulation_student_idx ON circulation (student_id);

-- Uma cópia só pode estar em uma reserva ou empréstimo ativo, mesmo sob concorrência.
CREATE UNIQUE INDEX circulation_active_copy_key
    ON circulation (copy_id) WHERE state IN ('RESERVED', 'BORROWED');
-- Um aluno não mantém duas reservas ou empréstimos ativos da mesma obra.
CREATE UNIQUE INDEX circulation_active_book_key
    ON circulation (student_id, book_id) WHERE state IN ('RESERVED', 'BORROWED');

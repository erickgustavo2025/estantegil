CREATE TABLE notices (
    id          uuid PRIMARY KEY,
    kind        text NOT NULL CHECK (kind IN ('RECOMMENDATION', 'CARE', 'GENERAL')),
    title       text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
    body        text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
    author_id   uuid NOT NULL REFERENCES persons (id),
    created_at  timestamptz NOT NULL
);
CREATE INDEX notices_created_idx ON notices (created_at DESC);

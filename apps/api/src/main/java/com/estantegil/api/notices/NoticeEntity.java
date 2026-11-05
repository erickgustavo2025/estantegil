package com.estantegil.api.notices;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "notices")
public class NoticeEntity {
    public enum Kind {
        RECOMMENDATION,
        CARE,
        GENERAL
    }

    @Id
    private UUID id;

    @Enumerated(EnumType.STRING)
    private Kind kind;

    private String title;
    private String body;

    @Column(name = "author_id")
    private UUID authorId;

    @Column(name = "created_at")
    private Instant createdAt;

    protected NoticeEntity() {}

    public NoticeEntity(UUID id, Kind kind, String title, String body, UUID authorId, Instant createdAt) {
        this.id = id;
        this.kind = kind;
        this.title = title;
        this.body = body;
        this.authorId = authorId;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public Kind getKind() {
        return kind;
    }

    public String getTitle() {
        return title;
    }

    public String getBody() {
        return body;
    }

    public UUID getAuthorId() {
        return authorId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

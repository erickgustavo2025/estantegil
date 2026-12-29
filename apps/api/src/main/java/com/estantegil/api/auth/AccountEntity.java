package com.estantegil.api.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "accounts")
public class AccountEntity {
    @Id
    private UUID id;

    @Column(name = "person_id")
    private UUID personId;

    private String email;

    @Column(name = "password_hash")
    private String passwordHash;

    @Column(name = "created_at")
    private Instant createdAt;

    @Column(name = "first_login_at")
    private Instant firstLoginAt;

    public void markLogin(Instant now) {
        if (firstLoginAt == null) firstLoginAt = now;
    }

    public boolean hasLoggedIn() {
        return firstLoginAt != null;
    }

    protected AccountEntity() {}

    public AccountEntity(UUID id, UUID personId, String email, String passwordHash, Instant createdAt) {
        this.id = id;
        this.personId = personId;
        this.email = email;
        this.passwordHash = passwordHash;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getPersonId() {
        return personId;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }
}

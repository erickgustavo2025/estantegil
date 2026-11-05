package com.estantegil.api.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "login_throttle")
public class ThrottleEntity {
    @Id
    @Column(name = "throttle_key")
    private String key;

    private int failures;

    @Column(name = "locked_until")
    private Instant lockedUntil;

    protected ThrottleEntity() {}

    public Instant getLockedUntil() {
        return lockedUntil;
    }
}

package com.estantegil.api.auth;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SessionRepository extends JpaRepository<SessionEntity, String> {
    @Query("""
            select new com.estantegil.api.auth.AuthenticatedUser(
                p.id, a.id, p.role, p.fullName, p.detail, p.initials)
            from SessionEntity s, AccountEntity a, PersonEntity p
            where s.tokenHash = :hash and s.revokedAt is null and s.expiresAt > :now
              and a.id = s.accountId and p.id = a.personId and p.active = true
            """)
    Optional<AuthenticatedUser> findActive(@Param("hash") String hash, @Param("now") Instant now);

    @Modifying
    @Query("update SessionEntity s set s.revokedAt = :now where s.tokenHash = :hash and s.revokedAt is null")
    int revoke(@Param("hash") String hash, @Param("now") Instant now);

    @Modifying
    @Query("update SessionEntity s set s.revokedAt = :now where s.accountId = :account and s.revokedAt is null")
    int revokeAll(@Param("account") UUID accountId, @Param("now") Instant now);
}

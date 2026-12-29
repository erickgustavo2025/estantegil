package com.estantegil.api.auth;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from PasswordResetToken t where t.tokenHash = :hash")
    Optional<PasswordResetToken> lockByHash(@Param("hash") String hash);

    @Query("select count(t) > 0 from PasswordResetToken t where t.accountId = :account and t.invitation = true and t.usedAt is null and t.expiresAt > :now")
    boolean hasPendingInvite(@Param("account") UUID accountId, @Param("now") Instant now);

    @Query("select count(t) > 0 from PasswordResetToken t where t.accountId = :account and t.invitation = true and t.usedAt is null and t.expiresAt <= :now")
    boolean hasExpiredInvite(@Param("account") UUID accountId, @Param("now") Instant now);

    /** Um link novo invalida os anteriores ainda não usados. */
    @Modifying
    @Query("update PasswordResetToken t set t.usedAt = :now where t.accountId = :account and t.usedAt is null")
    int expireAll(@Param("account") UUID accountId, @Param("now") Instant now);
}

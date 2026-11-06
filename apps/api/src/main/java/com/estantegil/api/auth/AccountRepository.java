package com.estantegil.api.auth;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AccountRepository extends JpaRepository<AccountEntity, UUID> {
    Optional<AccountEntity> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    Optional<AccountEntity> findByPersonId(UUID personId);

    java.util.List<AccountEntity> findAllByPersonIdIn(java.util.Collection<UUID> personIds);
}

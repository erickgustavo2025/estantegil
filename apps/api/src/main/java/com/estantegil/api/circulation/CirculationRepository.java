package com.estantegil.api.circulation;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CirculationRepository extends JpaRepository<CirculationEntity, UUID> {
    String ACTIVE = "(c.state = com.estantegil.api.circulation.CirculationState.BORROWED"
            + " or (c.state = com.estantegil.api.circulation.CirculationState.RESERVED and c.expiresAt > :now))";

    /** Reservas vencidas deixam de bloquear a cópia (necessário para os índices únicos parciais). */
    @Modifying
    @Query("""
            update CirculationEntity c
            set c.state = com.estantegil.api.circulation.CirculationState.EXPIRED, c.closedAt = :now
            where c.state = com.estantegil.api.circulation.CirculationState.RESERVED and c.expiresAt <= :now
            """)
    int expireHolds(@Param("now") Instant now);

    @Query("select c from CirculationEntity c where c.studentId = :student and " + ACTIVE + " order by c.createdAt desc")
    List<CirculationEntity> findActiveByStudent(@Param("student") UUID studentId, @Param("now") Instant now);

    @Query("select c from CirculationEntity c where c.state = com.estantegil.api.circulation.CirculationState.RESERVED"
            + " and c.expiresAt > :now order by c.createdAt desc")
    List<CirculationEntity> findHolds(@Param("now") Instant now);

    @Query("select c from CirculationEntity c where c.state = com.estantegil.api.circulation.CirculationState.BORROWED"
            + " order by c.dueAt")
    List<CirculationEntity> findLoans();

    @Query("select c from CirculationEntity c where c.code = :code and " + ACTIVE)
    Optional<CirculationEntity> findActiveByCode(@Param("code") String code, @Param("now") Instant now);

    @Query("select c.copyId from CirculationEntity c where c.copyId in :copies and " + ACTIVE)
    Set<String> activeCopyIds(@Param("copies") Collection<String> copyIds, @Param("now") Instant now);

    @Query("select c from CirculationEntity c where c.copyId in :copies and " + ACTIVE)
    List<CirculationEntity> findActiveByCopies(@Param("copies") Collection<String> copyIds, @Param("now") Instant now);

    boolean existsByCode(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from CirculationEntity c where c.id = :id")
    Optional<CirculationEntity> lockById(@Param("id") UUID id);
}

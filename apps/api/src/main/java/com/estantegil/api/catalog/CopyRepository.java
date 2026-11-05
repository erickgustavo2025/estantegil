package com.estantegil.api.catalog;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CopyRepository extends JpaRepository<CopyEntity, String> {
    List<CopyEntity> findByBookIdOrderById(String bookId);

    /** Trava as cópias em bom estado da obra para serializar reservas concorrentes. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from CopyEntity c where c.bookId = :bookId and c.condition = "
            + "com.estantegil.api.catalog.Condition.GOOD order by c.id")
    List<CopyEntity> lockGoodCopies(@Param("bookId") String bookId);

    @Query("""
            select distinct c.bookId from CopyEntity c
            where c.condition = com.estantegil.api.catalog.Condition.GOOD
              and not exists (
                select 1 from CirculationEntity r
                where r.copyId = c.id
                  and (r.state = com.estantegil.api.circulation.CirculationState.BORROWED
                       or (r.state = com.estantegil.api.circulation.CirculationState.RESERVED
                           and r.expiresAt > :now)))
            """)
    Set<String> bookIdsWithAvailableCopy(@Param("now") Instant now);
}

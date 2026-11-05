package com.estantegil.api.auth;

import java.time.Instant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ThrottleRepository extends JpaRepository<ThrottleEntity, String> {
    @Modifying
    @Query(value = """
            INSERT INTO login_throttle (throttle_key, failures, locked_until)
            VALUES (:key, 1, NULL)
            ON CONFLICT (throttle_key) DO UPDATE SET
              failures = CASE WHEN login_throttle.locked_until IS NOT NULL
                               AND login_throttle.locked_until <= :now
                              THEN 1 ELSE login_throttle.failures + 1 END,
              locked_until = CASE WHEN login_throttle.locked_until IS NOT NULL
                                   AND login_throttle.locked_until <= :now
                                  THEN NULL ELSE login_throttle.locked_until END
            """, nativeQuery = true)
    void countFailure(@Param("key") String key, @Param("now") Instant now);

    @Modifying
    @Query(value = """
            UPDATE login_throttle SET locked_until = :until
            WHERE throttle_key = :key AND failures >= :max AND locked_until IS NULL
            """, nativeQuery = true)
    void lockIfExceeded(@Param("key") String key, @Param("max") int max, @Param("until") Instant until);

    @Modifying
    @Query(value = "DELETE FROM login_throttle WHERE throttle_key = :key", nativeQuery = true)
    void clear(@Param("key") String key);
}

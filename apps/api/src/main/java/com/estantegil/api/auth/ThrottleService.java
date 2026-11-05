package com.estantegil.api.auth;

import com.estantegil.api.config.ApiException;
import com.estantegil.api.config.AppProperties;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Limite de tentativas por chave (matrícula ou e-mail), gravado em transação própria. */
@Service
public class ThrottleService {
    private final ThrottleRepository repository;
    private final AppProperties.Auth policy;
    private final Clock clock;

    ThrottleService(ThrottleRepository repository, AppProperties properties, Clock clock) {
        this.repository = repository;
        this.policy = properties.auth();
        this.clock = clock;
    }

    /** Consulta sem lançar exceção, para quem não pode marcar a transação para rollback. */
    @Transactional(readOnly = true)
    public boolean isLocked(String key) {
        Instant now = clock.instant();
        return repository.findById(key)
                .map(ThrottleEntity::getLockedUntil)
                .filter(until -> until.isAfter(now))
                .isPresent();
    }

    @Transactional(readOnly = true)
    public void ensureNotLocked(String key) {
        Instant now = clock.instant();
        repository.findById(key).map(ThrottleEntity::getLockedUntil).ifPresent(until -> {
            if (until != null && until.isAfter(now)) {
                long minutes = Math.max(1, (Duration.between(now, until).toSeconds() + 59) / 60);
                throw new ApiException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Muitas tentativas. Tente novamente em " + minutes + (minutes == 1 ? " minuto." : " minutos."));
            }
        });
    }

    /** Transação própria: a falha continua registrada mesmo quando a requisição é rejeitada. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordFailure(String key) {
        Instant now = clock.instant();
        repository.countFailure(key, now);
        repository.lockIfExceeded(
                key, policy.maxFailures(), now.plus(Duration.ofMinutes(policy.lockMinutes())));
    }

    @Transactional
    public void clear(String key) {
        repository.clear(key);
    }
}

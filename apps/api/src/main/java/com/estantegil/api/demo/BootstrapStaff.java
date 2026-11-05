package com.estantegil.api.demo;

import com.estantegil.api.auth.AccountEntity;
import com.estantegil.api.auth.AccountRepository;
import com.estantegil.api.auth.PersonEntity;
import com.estantegil.api.auth.PersonRepository;
import com.estantegil.api.auth.Role;
import com.estantegil.api.config.AppProperties;
import java.time.Clock;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Cria a primeira conta de bibliotecária a partir da configuração, se ainda não houver nenhuma. */
@Component
@ConditionalOnExpression("'${estantegil.bootstrap.staff-email:}' != ''")
public class BootstrapStaff implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(BootstrapStaff.class);

    private final PersonRepository people;
    private final AccountRepository accounts;
    private final PasswordEncoder encoder;
    private final AppProperties.Bootstrap config;
    private final Clock clock;

    BootstrapStaff(
            PersonRepository people,
            AccountRepository accounts,
            PasswordEncoder encoder,
            AppProperties properties,
            Clock clock) {
        this.people = people;
        this.accounts = accounts;
        this.encoder = encoder;
        this.config = properties.bootstrap();
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (people.existsByRole(Role.LIBRARIAN)) return;
        if (config.staffPassword() == null || config.staffPassword().length() < 12) {
            throw new IllegalStateException("A senha inicial da equipe precisa ter pelo menos 12 caracteres.");
        }
        UUID person = UUID.randomUUID();
        people.save(PersonEntity.staff(person, Role.LIBRARIAN, config.staffName(), "Bibliotecária", "BI"));
        accounts.save(new AccountEntity(
                UUID.randomUUID(), person, config.staffEmail().trim().toLowerCase(),
                encoder.encode(config.staffPassword()), clock.instant()));
        log.info("Conta inicial da equipe criada para {}", config.staffEmail());
    }
}

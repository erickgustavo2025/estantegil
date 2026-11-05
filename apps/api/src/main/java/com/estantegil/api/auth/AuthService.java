package com.estantegil.api.auth;

import com.estantegil.api.auth.AuthDtos.FirstAccessDto;
import com.estantegil.api.auth.AuthDtos.SessionDto;
import com.estantegil.api.auth.AuthDtos.UserDto;
import com.estantegil.api.config.ApiException;
import com.estantegil.api.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    static final int MIN_PASSWORD = 8;
    static final int MAX_PASSWORD_BYTES = 72; // limite do BCrypt
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final String IDENTITY_ERROR =
            "Não conseguimos confirmar esses dados. Confira a matrícula e a data de nascimento ou procure a biblioteca.";
    private static final String LOGIN_ERROR = "E-mail ou senha incorretos.";

    private final PersonRepository people;
    private final AccountRepository accounts;
    private final SessionRepository sessions;
    private final ThrottleService throttle;
    private final PasswordEncoder encoder;
    private final AppProperties properties;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();
    /** Hash descartável: iguala o tempo de resposta quando o e-mail não existe. */
    private final String dummyHash;

    AuthService(
            PersonRepository people,
            AccountRepository accounts,
            SessionRepository sessions,
            ThrottleService throttle,
            PasswordEncoder encoder,
            AppProperties properties,
            Clock clock) {
        this.people = people;
        this.accounts = accounts;
        this.sessions = sessions;
        this.throttle = throttle;
        this.encoder = encoder;
        this.properties = properties;
        this.clock = clock;
        this.dummyHash = encoder.encode("senha-descartavel-para-igualar-tempo");
    }

    /** Primeiro acesso: só confirma a identidade; o cadastro repete a conferência. */
    @Transactional
    public FirstAccessDto firstAccess(String registration, LocalDate birthDate) {
        PersonEntity person = verifyIdentity(registration, birthDate);
        if (accounts.findByPersonId(person.getId()).isPresent()) {
            throw new ApiException(
                    HttpStatus.CONFLICT, "Esta matrícula já tem cadastro. Entre com seu e-mail e senha.");
        }
        throttle.clear(identityKey(registration));
        return new FirstAccessDto(person.getFullName().split(" ")[0]);
    }

    @Transactional
    public SessionDto register(String registration, LocalDate birthDate, String email, String password) {
        PersonEntity person = verifyIdentity(registration, birthDate);
        if (accounts.findByPersonId(person.getId()).isPresent()) {
            throw new ApiException(
                    HttpStatus.CONFLICT, "Esta matrícula já tem cadastro. Entre com seu e-mail e senha.");
        }
        String normalized = normalizeEmail(email);
        if (!EMAIL.matcher(normalized).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Digite um e-mail válido, como nome@exemplo.com.");
        }
        validatePassword(password);
        AccountEntity account = new AccountEntity(
                UUID.randomUUID(), person.getId(), normalized, encoder.encode(password), clock.instant());
        try {
            accounts.saveAndFlush(account);
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "Este e-mail já está em uso. Use outro endereço.");
        }
        throttle.clear(identityKey(registration));
        return new SessionDto(openSession(account.getId()), UserDto.of(person));
    }

    @Transactional
    public SessionDto login(String email, String password) {
        String normalized = normalizeEmail(email);
        String key = "email:" + normalized;
        throttle.ensureNotLocked(key);
        Optional<AccountEntity> account = accounts.findByEmailIgnoreCase(normalized);
        boolean matches = encoder.matches(password, account.map(AccountEntity::getPasswordHash).orElse(dummyHash));
        if (account.isEmpty() || !matches) {
            throttle.recordFailure(key);
            throw new ApiException(HttpStatus.UNAUTHORIZED, LOGIN_ERROR);
        }
        throttle.clear(key);
        PersonEntity person = people.findById(account.get().getPersonId()).orElseThrow();
        return new SessionDto(openSession(account.get().getId()), UserDto.of(person));
    }

    /**
     * Recuperação da prévia: repete matrícula e nascimento. Quando houver envio de e-mail,
     * trocar por link temporário de uso único (ver docs/SEGURANCA.md).
     */
    @Transactional
    public void resetPassword(String registration, LocalDate birthDate, String password) {
        PersonEntity person = verifyIdentity(registration, birthDate);
        AccountEntity account = accounts
                .findByPersonId(person.getId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.CONFLICT, "Você ainda não criou uma conta. Use Primeiro acesso para começar."));
        validatePassword(password);
        account.setPasswordHash(encoder.encode(password));
        sessions.revokeAll(account.getId(), clock.instant());
        throttle.clear(identityKey(registration));
    }

    @Transactional
    public void logout(String rawToken) {
        sessions.revoke(hash(rawToken), clock.instant());
    }

    @Transactional(readOnly = true)
    public Optional<AuthenticatedUser> authenticate(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) return Optional.empty();
        return sessions.findActive(hash(rawToken), clock.instant());
    }

    private PersonEntity verifyIdentity(String registration, LocalDate birthDate) {
        String key = identityKey(registration);
        throttle.ensureNotLocked(key);
        Optional<PersonEntity> person = people.findByRegistrationAndBirthDate(digits(registration), birthDate);
        if (person.isEmpty()) {
            throttle.recordFailure(key);
            throw new ApiException(HttpStatus.BAD_REQUEST, IDENTITY_ERROR);
        }
        return person.get();
    }

    private String openSession(UUID accountId) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Instant now = clock.instant();
        sessions.save(new SessionEntity(
                hash(token), accountId, now, now.plus(Duration.ofHours(properties.auth().sessionHours()))));
        return token;
    }

    private static void validatePassword(String password) {
        if (password.length() < MIN_PASSWORD || password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "A senha precisa ter entre 8 e 72 caracteres.");
        }
    }

    private static String identityKey(String registration) {
        return "id:" + digits(registration);
    }

    private static String digits(String value) {
        return value.replaceAll("\\D", "");
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }

    static String hash(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}

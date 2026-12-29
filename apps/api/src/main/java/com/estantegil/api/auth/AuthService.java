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
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(AuthService.class);
    static final int MIN_PASSWORD = 8;
    static final int MAX_PASSWORD_BYTES = 72; // limite do BCrypt
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final String IDENTITY_ERROR =
            "Não conseguimos confirmar esses dados. Confira a matrícula e a data de nascimento ou procure a biblioteca.";
    private static final String LOGIN_ERROR = "E-mail ou senha incorretos.";
    private static final String INACTIVE = "Esta conta está desativada. Procure a biblioteca.";

    private final PersonRepository people;
    private final AccountRepository accounts;
    private final SessionRepository sessions;
    private final ThrottleService throttle;
    private final PasswordResetTokenRepository resetTokens;
    private final PasswordResetMailer mailer;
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
            PasswordResetTokenRepository resetTokens,
            PasswordResetMailer mailer,
            PasswordEncoder encoder,
            AppProperties properties,
            Clock clock) {
        this.people = people;
        this.accounts = accounts;
        this.sessions = sessions;
        this.throttle = throttle;
        this.resetTokens = resetTokens;
        this.mailer = mailer;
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
        // Só depois da senha certa: sem ela, conta desativada e inexistente parecem iguais.
        if (!person.isActive()) throw new ApiException(HttpStatus.FORBIDDEN, INACTIVE);
        account.get().markLogin(clock.instant());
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

    /**
     * Pede um link de recuperação. A resposta é sempre a mesma, exista ou não a conta; os pedidos
     * por e-mail são limitados como as tentativas de login.
     */
    @Transactional
    public void requestReset(String email) {
        String normalized = normalizeEmail(email);
        String key = "reset:" + normalized;
        if (throttle.isLocked(key)) return;
        throttle.recordFailure(key);
        Optional<AccountEntity> account = accounts.findByEmailIgnoreCase(normalized);
        if (account.isEmpty()) return;
        PersonEntity person = people.findById(account.get().getPersonId()).orElseThrow();
        if (!person.isActive()) return;
        Instant now = clock.instant();
        resetTokens.expireAll(account.get().getId(), now);
        String token = randomToken();
        int minutes = properties.mail().resetMinutes();
        resetTokens.save(new PasswordResetToken(
                hash(token), account.get().getId(), now, now.plus(Duration.ofMinutes(minutes)), false));
        String link = properties.mail().publicUrl().replaceAll("/+$", "") + "/?redefinir=" + token;
        try {
            mailer.send(account.get().getEmail(), person.getFullName().split(" ")[0], link, minutes);
        } catch (RuntimeException e) {
            log.error("Falha ao enviar o e-mail de recuperação: {}", e.getClass().getSimpleName());
        }
    }

    /** Troca a senha com um link válido: uso único, dentro do prazo, e encerra as sessões. */
    @Transactional
    public void resetWithToken(String rawToken, String password) {
        Instant now = clock.instant();
        PasswordResetToken token = resetTokens.lockByHash(hash(rawToken))
                .filter(t -> t.usableAt(now))
                .orElseThrow(() -> new ApiException(
                        HttpStatus.BAD_REQUEST, "Este link é inválido ou expirou. Peça um novo."));
        validatePassword(password);
        AccountEntity account = accounts.findById(token.getAccountId()).orElseThrow();
        if (!people.findById(account.getPersonId()).map(PersonEntity::isActive).orElse(false)) {
            throw new ApiException(HttpStatus.FORBIDDEN, INACTIVE);
        }
        account.setPasswordHash(encoder.encode(password));
        token.use(now);
        sessions.revokeAll(account.getId(), now);
    }

    public record Invite(String link, boolean emailed) {}

    static final int INVITE_HOURS = 72;

    /** Cria a conta de alguém da equipe, sem senha utilizável, e devolve o convite para criá-la. */
    @Transactional
    public Invite createStaff(String name, String email, Role role) {
        String fullName = name == null ? "" : name.replaceAll("\\s+", " ").strip();
        if (fullName.length() < 2 || fullName.length() > 120) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Informe o nome com até 120 caracteres.");
        }
        String normalized = normalizeEmail(email == null ? "" : email);
        if (!EMAIL.matcher(normalized).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Digite um e-mail válido, como nome@exemplo.com.");
        }
        if (role == null || !role.isStaff()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Escolha monitoria ou bibliotecária.");
        }
        if (accounts.existsByEmailIgnoreCase(normalized)) {
            throw new ApiException(HttpStatus.CONFLICT, "Este e-mail já está em uso. Use outro endereço.");
        }
        String[] parts = fullName.split(" ");
        String initials = (parts[0].substring(0, 1)
                        + (parts.length > 1 ? parts[parts.length - 1].substring(0, 1) : ""))
                .toUpperCase();
        PersonEntity person = people.save(PersonEntity.staff(
                UUID.randomUUID(), role, fullName, role == Role.LIBRARIAN ? "Bibliotecária" : "Monitoria", initials));
        AccountEntity account = new AccountEntity(
                UUID.randomUUID(), person.getId(), normalized, encoder.encode(randomToken()), clock.instant());
        try {
            accounts.saveAndFlush(account);
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "Este e-mail já está em uso. Use outro endereço.");
        }
        return issueInvite(account, person);
    }

    /** Gera um novo convite (o anterior deixa de valer). */
    @Transactional
    public Invite reinvite(UUID personId) {
        PersonEntity person = people.findById(personId)
                .filter(p -> p.getRole().isStaff())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Pessoa da equipe não encontrada."));
        if (!person.isActive()) throw new ApiException(HttpStatus.CONFLICT, "Reative a conta antes de convidar.");
        AccountEntity account = accounts.findByPersonId(personId).orElseThrow();
        return issueInvite(account, person);
    }

    private Invite issueInvite(AccountEntity account, PersonEntity person) {
        Instant now = clock.instant();
        resetTokens.expireAll(account.getId(), now);
        String token = randomToken();
        resetTokens.save(new PasswordResetToken(
                hash(token), account.getId(), now, now.plus(Duration.ofHours(INVITE_HOURS)), true));
        String link = properties.mail().publicUrl().replaceAll("/+$", "") + "/?redefinir=" + token;
        boolean emailed = false;
        if (mailer.sendsEmail()) {
            try {
                mailer.sendInvite(account.getEmail(), person.getFullName().split(" ")[0], link, INVITE_HOURS);
                emailed = true;
            } catch (RuntimeException e) {
                log.error("Falha ao enviar o convite: {}", e.getClass().getSimpleName());
            }
        }
        return new Invite(link, emailed);
    }

    /** Desativa ou reativa uma pessoa. Desativar encerra as sessões na hora. */
    @Transactional
    public PersonEntity setActive(UUID personId, boolean active, AuthenticatedUser actor) {
        PersonEntity person = people.lockById(personId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Pessoa não encontrada."));
        if (!active && person.getId().equals(actor.personId())) {
            throw new ApiException(HttpStatus.CONFLICT, "Você não pode desativar a própria conta.");
        }
        if (!active && person.getRole() == Role.LIBRARIAN && people.countByRoleAndActiveTrue(Role.LIBRARIAN) <= 1) {
            throw new ApiException(HttpStatus.CONFLICT, "A escola precisa de ao menos uma bibliotecária ativa.");
        }
        person.setActive(active);
        if (!active) accounts.findByPersonId(personId).ifPresent(a -> sessions.revokeAll(a.getId(), clock.instant()));
        return person;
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
        if (!person.get().isActive()) throw new ApiException(HttpStatus.FORBIDDEN, INACTIVE);
        return person.get();
    }

    private String randomToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String openSession(UUID accountId) {
        String token = randomToken();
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

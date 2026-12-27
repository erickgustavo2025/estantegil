package com.estantegil.api.circulation;

import com.estantegil.api.auth.AuthenticatedUser;
import com.estantegil.api.auth.PersonRepository;
import com.estantegil.api.catalog.BookRepository;
import com.estantegil.api.catalog.CopyEntity;
import com.estantegil.api.catalog.CopyRepository;
import com.estantegil.api.catalog.Condition;
import com.estantegil.api.config.ApiException;
import com.estantegil.api.config.AppProperties;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Regras de reserva, retirada e devolução. Toda a disponibilidade é decidida aqui, em transação. */
@Service
public class CirculationService {
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final CirculationRepository records;
    private final CopyRepository copies;
    private final BookRepository books;
    private final PersonRepository people;
    private final AppProperties.Policy policy;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    CirculationService(
            CirculationRepository records,
            CopyRepository copies,
            BookRepository books,
            PersonRepository people,
            AppProperties properties,
            Clock clock) {
        this.records = records;
        this.copies = copies;
        this.books = books;
        this.people = people;
        this.policy = properties.policy();
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CirculationEntity> mine(AuthenticatedUser student) {
        return records.findActiveByStudent(student.personId(), clock.instant());
    }

    @Transactional
    public CirculationEntity reserve(AuthenticatedUser student, String bookId) {
        Instant now = clock.instant();
        // Serializa as reservas do mesmo aluno para que o limite não seja ultrapassado.
        people.lockById(student.personId()).orElseThrow();
        records.expireHolds(now);
        if (!books.existsById(bookId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Livro não encontrado.");
        }
        List<CirculationEntity> active = records.findActiveByStudent(student.personId(), now);
        if (active.stream().anyMatch(r -> r.getBookId().equals(bookId))) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Você já tem uma reserva ou empréstimo deste livro. Veja em Minha estante.");
        }
        if (active.size() >= policy.maxActive()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Você já tem dois livros entre reservas e empréstimos. Cancele uma reserva ou devolva um exemplar para continuar.");
        }
        // Trava as cópias da obra: reservas concorrentes do mesmo livro passam uma de cada vez.
        List<CopyEntity> candidates = copies.lockGoodCopies(bookId);
        Set<String> taken = candidates.isEmpty()
                ? Set.of()
                : records.activeCopyIds(candidates.stream().map(CopyEntity::getId).toList(), now);
        CopyEntity copy = candidates.stream()
                .filter(c -> !taken.contains(c.getId()))
                .findFirst()
                .orElseThrow(() -> new ApiException(
                        HttpStatus.CONFLICT,
                        "Este livro ficou indisponível. Escolha outra leitura ou consulte a biblioteca."));
        CirculationEntity record = new CirculationEntity(
                UUID.randomUUID(),
                newCode(),
                student.personId(),
                copy.getId(),
                bookId,
                CirculationState.RESERVED,
                now,
                now.plus(Duration.ofHours(policy.holdHours())),
                null);
        try {
            return records.saveAndFlush(record);
        } catch (DataIntegrityViolationException e) {
            // Os índices únicos parciais são a última barreira contra reserva dupla.
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Este livro ficou indisponível. Escolha outra leitura ou consulte a biblioteca.");
        }
    }

    @Transactional
    public void cancel(AuthenticatedUser student, UUID id) {
        Instant now = clock.instant();
        records.expireHolds(now);
        CirculationEntity record = records.lockById(id)
                .filter(r -> r.getStudentId().equals(student.personId()))
                .filter(r -> r.getState() == CirculationState.RESERVED)
                .orElseThrow(() ->
                        new ApiException(HttpStatus.NOT_FOUND, "Não foi possível cancelar esta reserva."));
        record.close(CirculationState.CANCELED, now);
    }

    @Transactional(readOnly = true)
    public List<CirculationEntity> holds() {
        return records.findHolds(clock.instant());
    }

    @Transactional(readOnly = true)
    public List<CirculationEntity> loans() {
        return records.findLoans();
    }

    @Transactional(readOnly = true)
    public CirculationEntity findByCode(String code) {
        return records.findActiveByCode(code.trim().toUpperCase(), clock.instant())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Código não encontrado. Confira os caracteres ou busque pela lista de reservas."));
    }

    @Transactional
    public CirculationEntity checkout(UUID id) {
        Instant now = clock.instant();
        CirculationEntity record = records.lockById(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "Esta reserva já foi atendida ou não está mais disponível."));
        if (record.getState() != CirculationState.RESERVED) {
            throw new ApiException(
                    HttpStatus.CONFLICT, "Esta reserva já foi atendida ou não está mais disponível.");
        }
        if (!record.getExpiresAt().isAfter(now)) {
            throw new ApiException(
                    HttpStatus.CONFLICT, "O prazo desta reserva terminou. Peça ao aluno para reservar novamente.");
        }
        CopyEntity copy = copies.findById(record.getCopyId()).orElseThrow();
        if (copy.getCondition() != Condition.GOOD) {
            throw new ApiException(
                    HttpStatus.CONFLICT, "O exemplar está indisponível. Confira o acervo antes da entrega.");
        }
        record.borrow(now.plus(Duration.ofDays(policy.loanDays())));
        return record;
    }

    @Transactional
    public CirculationEntity returnBook(UUID id, boolean damaged) {
        Instant now = clock.instant();
        CirculationEntity record = records.lockById(id)
                .filter(r -> r.getState() == CirculationState.BORROWED)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.CONFLICT, "Este empréstimo já foi devolvido ou não foi encontrado."));
        record.close(CirculationState.RETURNED, now);
        if (damaged) {
            copies.findById(record.getCopyId()).orElseThrow().setCondition(Condition.DAMAGED);
        }
        return record;
    }

    /** O que aconteceu com a reserva do exemplar que saiu de circulação. */
    public enum HoldOutcome {
        MOVED,
        CANCELED
    }

    /**
     * Muda o estado de um exemplar. Se ele estava reservado e foi danificado, a reserva passa para
     * outro exemplar livre da mesma obra; sem outro, é cancelada e o aluno vê o aviso na estante.
     */
    @Transactional
    public Optional<HoldOutcome> changeCondition(String copyId, Condition condition) {
        Instant now = clock.instant();
        String bookId = copies.bookIdOf(copyId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Exemplar não encontrado."));
        // Mesma ordem de travas da reserva: primeiro as vencidas, depois os exemplares.
        records.expireHolds(now);
        List<CopyEntity> all = copies.lockCopies(bookId);
        CopyEntity copy = all.stream().filter(c -> c.getId().equals(copyId)).findFirst().orElseThrow();
        copy.setCondition(condition);
        if (condition == Condition.GOOD) return Optional.empty();

        CirculationEntity hold = records.lockHoldOfCopy(copyId).orElse(null);
        if (hold == null) return Optional.empty();
        Set<String> taken = records.activeCopyIds(all.stream().map(CopyEntity::getId).toList(), now);
        Optional<CopyEntity> other = all.stream()
                .filter(c -> c.getCondition() == Condition.GOOD && !taken.contains(c.getId()))
                .findFirst();
        if (other.isPresent()) {
            hold.moveTo(other.get().getId());
            return Optional.of(HoldOutcome.MOVED);
        }
        hold.cancelByLibrary(now);
        return Optional.of(HoldOutcome.CANCELED);
    }

    /** Avisos de reserva cancelada pela biblioteca: ficam uma semana ou até o aluno reservar de novo. */
    @Transactional(readOnly = true)
    public List<CirculationEntity> canceledByLibrary(AuthenticatedUser student) {
        return records.findCanceledByLibrary(student.personId(), clock.instant().minus(Duration.ofDays(7)));
    }

    private String newCode() {
        for (int attempt = 0; attempt < 8; attempt++) {
            StringBuilder code = new StringBuilder("EG-");
            for (int i = 0; i < 8; i++) code.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
            if (!records.existsByCode(code.toString())) return code.toString();
        }
        throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Não foi possível gerar o código da reserva.");
    }
}

package com.estantegil.api.admin;

import com.estantegil.api.catalog.BookEntity;
import com.estantegil.api.catalog.BookRepository;
import com.estantegil.api.catalog.Condition;
import com.estantegil.api.catalog.CopyEntity;
import com.estantegil.api.catalog.CopyRepository;
import com.estantegil.api.circulation.CirculationEntity;
import com.estantegil.api.circulation.CirculationRepository;
import com.estantegil.api.circulation.CirculationService;
import com.estantegil.api.circulation.CirculationService.HoldOutcome;
import com.estantegil.api.config.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.text.Normalizer;
import java.time.Clock;
import java.time.Year;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Gestão do acervo: só a bibliotecária (regra em SecurityConfig). */
@RestController
@RequestMapping("/api/admin")
public class CatalogAdminController {
    static final Set<String> CATEGORIES = Set.of("Literatura brasileira", "Ficção", "Poesia", "Tecnologia");
    static final int MAX_COPIES = 20;

    public enum CopyStatus {
        AVAILABLE,
        RESERVED,
        BORROWED,
        DAMAGED
    }

    public record CopyDto(String id, Condition condition, CopyStatus status) {}

    public record NewBook(
            String title,
            String author,
            String category,
            String description,
            Integer year,
            Integer pages,
            String recommendation,
            Integer copies) {}

    /** {@code reservation}: se havia reserva no exemplar, diz se ela mudou de exemplar ou foi cancelada. */
    public record ConditionDto(String id, Condition condition, CopyStatus status, HoldOutcome reservation) {}

    public record ConditionRequest(@NotNull Condition condition) {}

    public record CreatedBook(String id, int copies) {}

    private final BookRepository books;
    private final CopyRepository copies;
    private final CirculationRepository circulation;
    private final CirculationService service;
    private final Clock clock;

    CatalogAdminController(
            BookRepository books,
            CopyRepository copies,
            CirculationRepository circulation,
            CirculationService service,
            Clock clock) {
        this.books = books;
        this.copies = copies;
        this.circulation = circulation;
        this.service = service;
        this.clock = clock;
    }

    @GetMapping("/books/{id}/copies")
    @Transactional(readOnly = true)
    List<CopyDto> listCopies(@PathVariable String id) {
        if (!books.existsById(id)) throw new ApiException(HttpStatus.NOT_FOUND, "Livro não encontrado.");
        return describe(copies.findByBookIdOrderById(id));
    }

    @PostMapping("/books")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    CreatedBook createBook(@RequestBody NewBook request) {
        String title = text(request.title(), "título", 160);
        String author = text(request.author(), "autoria", 120);
        String description = text(request.description(), "descrição", 1000);
        String category = request.category() == null ? "" : request.category().strip();
        if (!CATEGORIES.contains(category)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Escolha uma das categorias do acervo.");
        }
        int maxYear = Year.now(clock.withZone(ZoneId.of("America/Recife"))).getValue() + 1;
        int year = number(request.year(), "O ano de publicação", 0, maxYear);
        int pages = number(request.pages(), "O número de páginas", 1, 10_000);
        int count = number(request.copies(), "A quantidade de exemplares", 1, MAX_COPIES);
        String recommendation = request.recommendation() == null || request.recommendation().isBlank()
                ? null
                : text(request.recommendation(), "indicação", 300);

        String id = uniqueId(slug(title));
        books.save(new BookEntity(id, title, author, category, description, year, pages, null, recommendation));
        for (int i = 1; i <= count; i++) copies.save(new CopyEntity(copyId(id, i), id, Condition.GOOD));
        return new CreatedBook(id, count);
    }

    @PostMapping("/books/{id}/copies")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    CopyDto addCopy(@PathVariable String id) {
        if (!books.existsById(id)) throw new ApiException(HttpStatus.NOT_FOUND, "Livro não encontrado.");
        List<CopyEntity> existing = copies.findByBookIdOrderById(id);
        if (existing.size() >= 99) throw new ApiException(HttpStatus.CONFLICT, "Limite de exemplares atingido.");
        int next = existing.stream()
                        .map(c -> c.getId().substring(c.getId().lastIndexOf('-') + 1))
                        .filter(s -> s.matches("\\d+"))
                        .mapToInt(Integer::parseInt)
                        .max()
                        .orElse(0)
                + 1;
        try {
            CopyEntity copy = copies.saveAndFlush(new CopyEntity(copyId(id, next), id, Condition.GOOD));
            return describe(List.of(copy)).get(0);
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "Outro exemplar foi criado agora. Tente de novo.");
        }
    }

    /** Marca um exemplar como danificado (sai de circulação) ou recuperado (volta a circular). */
    @PostMapping("/copies/{id}/condition")
    @Transactional
    ConditionDto setCondition(@PathVariable String id, @Valid @RequestBody ConditionRequest request) {
        HoldOutcome reservation = service.changeCondition(id, request.condition()).orElse(null);
        CopyDto copy = describe(List.of(copies.findById(id).orElseThrow())).get(0);
        return new ConditionDto(copy.id(), copy.condition(), copy.status(), reservation);
    }

    private List<CopyDto> describe(List<CopyEntity> list) {
        Map<String, CirculationEntity> active = list.isEmpty()
                ? Map.of()
                : circulation.findActiveByCopies(list.stream().map(CopyEntity::getId).toList(), clock.instant())
                        .stream()
                        .collect(Collectors.toMap(CirculationEntity::getCopyId, Function.identity(), (a, b) -> a));
        return list.stream()
                .map(c -> {
                    CirculationEntity record = active.get(c.getId());
                    CopyStatus status = record != null
                            ? (record.getState().name().equals("BORROWED") ? CopyStatus.BORROWED : CopyStatus.RESERVED)
                            : c.getCondition() == Condition.DAMAGED ? CopyStatus.DAMAGED : CopyStatus.AVAILABLE;
                    return new CopyDto(c.getId(), c.getCondition(), status);
                })
                .toList();
    }

    private String uniqueId(String base) {
        String candidate = base;
        for (int i = 2; books.existsById(candidate); i++) candidate = base + "-" + i;
        return candidate;
    }

    static String slug(String title) {
        String ascii = Normalizer.normalize(title, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        String slug = ascii.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        if (slug.length() > 60) slug = slug.substring(0, 60).replaceAll("-$", "");
        return slug.isEmpty() ? "livro" : slug;
    }

    private static String copyId(String bookId, int number) {
        return bookId + "-" + String.format("%02d", number);
    }

    private static String text(String value, String field, int max) {
        String clean = value == null ? "" : value.strip();
        if (clean.isEmpty() || clean.length() > max) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "Preencha " + field + " com até " + max + " caracteres.");
        }
        return clean;
    }

    private static int number(Integer value, String label, int min, int max) {
        if (value == null || value < min || value > max) {
            throw new ApiException(HttpStatus.BAD_REQUEST, label + " precisa estar entre " + min + " e " + max + ".");
        }
        return value;
    }
}

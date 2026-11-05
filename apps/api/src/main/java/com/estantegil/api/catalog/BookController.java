package com.estantegil.api.catalog;

import java.time.Clock;
import java.util.List;
import java.util.Set;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/books")
public class BookController {
    public record BookDto(
            String id,
            String title,
            String author,
            String category,
            String description,
            int year,
            int pages,
            String cover,
            String recommendation,
            boolean available) {}

    private final BookRepository books;
    private final CopyRepository copies;
    private final Clock clock;

    BookController(BookRepository books, CopyRepository copies, Clock clock) {
        this.books = books;
        this.copies = copies;
        this.clock = clock;
    }

    /** O aluno vê só se há exemplar disponível; o controle por exemplar fica com a equipe. */
    @GetMapping
    @Transactional(readOnly = true)
    List<BookDto> list() {
        Set<String> available = copies.bookIdsWithAvailableCopy(clock.instant());
        return books.findAll().stream()
                .sorted(java.util.Comparator.comparing(BookEntity::getTitle, String.CASE_INSENSITIVE_ORDER))
                .map(b -> new BookDto(
                        b.getId(),
                        b.getTitle(),
                        b.getAuthor(),
                        b.getCategory(),
                        b.getDescription(),
                        b.getYear(),
                        b.getPages(),
                        b.getCover(),
                        b.getRecommendation(),
                        available.contains(b.getId())))
                .toList();
    }
}

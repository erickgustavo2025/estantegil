package com.estantegil.api.notices;

import com.estantegil.api.auth.AuthenticatedUser;
import com.estantegil.api.auth.PersonEntity;
import com.estantegil.api.auth.PersonRepository;
import com.estantegil.api.config.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Mural: todos leem; monitoria e bibliotecária publicam e removem (regras em SecurityConfig). */
@RestController
@RequestMapping("/api/notices")
public class NoticeController {
    public record NoticeDto(
            UUID id, NoticeEntity.Kind kind, String title, String body, String authorName, Instant createdAt) {}

    public record NoticeRequest(@NotNull NoticeEntity.Kind kind, String title, String body) {}

    private final NoticeRepository notices;
    private final PersonRepository people;
    private final Clock clock;

    NoticeController(NoticeRepository notices, PersonRepository people, Clock clock) {
        this.notices = notices;
        this.people = people;
        this.clock = clock;
    }

    @GetMapping
    @Transactional(readOnly = true)
    List<NoticeDto> list() {
        List<NoticeEntity> latest = notices.findTop50ByOrderByCreatedAtDesc();
        Map<UUID, String> names = people.findAllById(
                        latest.stream().map(NoticeEntity::getAuthorId).distinct().toList())
                .stream()
                .collect(Collectors.toMap(PersonEntity::getId, PersonEntity::getFullName));
        return latest.stream().map(n -> dto(n, names.getOrDefault(n.getAuthorId(), ""))).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    NoticeDto create(@AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody NoticeRequest request) {
        String title = clean(request.title());
        String body = clean(request.body());
        if (title.isEmpty() || title.length() > 120) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "O título precisa ter entre 1 e 120 caracteres.");
        }
        if (body.isEmpty() || body.length() > 1000) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "O texto precisa ter entre 1 e 1000 caracteres.");
        }
        NoticeEntity notice = notices.save(
                new NoticeEntity(UUID.randomUUID(), request.kind(), title, body, user.personId(), clock.instant()));
        return dto(notice, user.name());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    void delete(@PathVariable UUID id) {
        if (!notices.existsById(id)) throw new ApiException(HttpStatus.NOT_FOUND, "Aviso não encontrado.");
        notices.deleteById(id);
    }

    private static String clean(String value) {
        return value == null ? "" : value.strip();
    }

    private static NoticeDto dto(NoticeEntity n, String author) {
        return new NoticeDto(n.getId(), n.getKind(), n.getTitle(), n.getBody(), author, n.getCreatedAt());
    }
}

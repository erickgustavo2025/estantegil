package com.estantegil.api.admin;

import com.estantegil.api.auth.AccountRepository;
import com.estantegil.api.auth.PersonEntity;
import com.estantegil.api.auth.PersonRepository;
import com.estantegil.api.config.ApiException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Alunos: consulta e importação da lista da secretaria. Só a bibliotecária. */
@RestController
@RequestMapping("/api/admin/students")
public class StudentAdminController {
    static final int MAX_CSV_CHARS = 1_000_000;

    /** Sem data de nascimento na resposta: ela só serve para o primeiro acesso. */
    public record StudentDto(
            UUID id, String name, String registration, String detail, boolean active, boolean hasAccount) {}

    public record StudentPage(long total, long matched, List<String> classrooms, List<StudentDto> items) {}

    public record ImportRequest(String csv) {}

    public record ImportResult(
            boolean applied, int created, int updated, int unchanged, List<StudentCsv.LineError> errors) {}

    private final PersonRepository people;
    private final AccountRepository accounts;
    private final Clock clock;

    StudentAdminController(PersonRepository people, AccountRepository accounts, Clock clock) {
        this.people = people;
        this.accounts = accounts;
        this.clock = clock;
    }

    @GetMapping
    @Transactional(readOnly = true)
    StudentPage list(@RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "") String classroom,
            @RequestParam(defaultValue = "0") int page) {
        if (page < 0) throw new ApiException(HttpStatus.BAD_REQUEST, "Página inválida.");
        String term = java.text.Normalizer.normalize(q.strip(), java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase(java.util.Locale.ROOT)
                .replace("%", "").replace("_", "").replace("\\", "");
        var result = people.searchStudents("%" + term + "%", classroom, PageRequest.of(page, 50));
        List<PersonEntity> found = result.getContent();
        Set<UUID> withAccount = accounts.findAllByPersonIdIn(found.stream().map(PersonEntity::getId).toList())
                .stream()
                .map(a -> a.getPersonId())
                .collect(Collectors.toSet());
        return new StudentPage(
                people.countByRole(com.estantegil.api.auth.Role.STUDENT),
                result.getTotalElements(), people.classrooms(),
                found.stream()
                        .map(p -> new StudentDto(
                                p.getId(), p.getFullName(), p.getRegistration(), p.getDetail(), p.isActive(),
                                withAccount.contains(p.getId())))
                        .toList());
    }

    /**
     * Confere ({@code apply=false}) ou importa a lista. A importação é tudo ou nada: com qualquer
     * linha inválida, nada é gravado. Alunos que não estão no arquivo continuam como estão.
     */
    @PostMapping("/import")
    @Transactional
    ImportResult importCsv(@RequestParam(defaultValue = "false") boolean apply, @RequestBody ImportRequest request) {
        String csv = request.csv() == null ? "" : request.csv();
        if (csv.length() > MAX_CSV_CHARS) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "O arquivo passa de 1 MB. Divida em partes.");
        }
        LocalDate today = LocalDate.now(clock.withZone(ZoneId.of("America/Recife")));
        StudentCsv.Result parsed = StudentCsv.parse(csv, today);
        Map<String, PersonEntity> existing = people.findAllByRegistrationIn(
                        parsed.rows().stream().map(StudentCsv.Row::registration).toList())
                .stream()
                .collect(Collectors.toMap(PersonEntity::getRegistration, Function.identity()));

        int created = 0, updated = 0, unchanged = 0;
        for (StudentCsv.Row row : parsed.rows()) {
            String detail = row.classroom().isEmpty() ? "Estudante" : row.classroom();
            String initials = StudentCsv.initials(row.name());
            PersonEntity current = existing.get(row.registration());
            if (current == null) {
                created++;
                if (apply && parsed.errors().isEmpty()) {
                    people.save(PersonEntity.student(
                            UUID.randomUUID(), row.name(), detail, initials, row.registration(), row.birthDate()));
                }
            } else if (wouldChange(current, row, detail, initials)) {
                updated++;
                if (apply && parsed.errors().isEmpty()) {
                    current.updateStudent(row.name(), detail, initials, row.birthDate());
                }
            } else {
                unchanged++;
            }
        }
        boolean applied = apply && parsed.errors().isEmpty();
        return new ImportResult(applied, created, updated, unchanged, parsed.errors());
    }

    private static boolean wouldChange(PersonEntity p, StudentCsv.Row row, String detail, String initials) {
        return !row.name().equals(p.getFullName())
                || !detail.equals(p.getDetail())
                || !initials.equals(p.getInitials())
                || !row.birthDate().equals(p.getBirthDate());
    }
}

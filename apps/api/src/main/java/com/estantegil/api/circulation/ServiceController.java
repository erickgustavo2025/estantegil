package com.estantegil.api.circulation;

import com.estantegil.api.auth.PersonEntity;
import com.estantegil.api.auth.PersonRepository;
import com.estantegil.api.circulation.CirculationDtos.ReturnRequest;
import com.estantegil.api.circulation.CirculationDtos.StaffRecord;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Atendimento da biblioteca: restrito à equipe pela configuração de segurança. */
@RestController
@RequestMapping("/api/service")
public class ServiceController {
    private final CirculationService service;
    private final PersonRepository people;

    ServiceController(CirculationService service, PersonRepository people) {
        this.service = service;
        this.people = people;
    }

    @GetMapping("/holds")
    @Transactional(readOnly = true)
    List<StaffRecord> holds() {
        return staff(service.holds());
    }

    @GetMapping("/loans")
    @Transactional(readOnly = true)
    List<StaffRecord> loans() {
        return staff(service.loans());
    }

    @GetMapping("/lookup")
    @Transactional(readOnly = true)
    StaffRecord lookup(@RequestParam String code) {
        return staff(List.of(service.findByCode(code))).get(0);
    }

    @PostMapping("/circulation/{id}/checkout")
    @Transactional
    StaffRecord checkout(@PathVariable UUID id) {
        return staff(List.of(service.checkout(id))).get(0);
    }

    @PostMapping("/circulation/{id}/return")
    @Transactional
    StaffRecord returnBook(@PathVariable UUID id, @RequestBody(required = false) ReturnRequest request) {
        boolean damaged = request != null && request.damaged();
        return staff(List.of(service.returnBook(id, damaged))).get(0);
    }

    private List<StaffRecord> staff(Collection<CirculationEntity> records) {
        Map<UUID, String> names = people.findAllById(
                        records.stream().map(CirculationEntity::getStudentId).distinct().toList())
                .stream()
                .collect(Collectors.toMap(PersonEntity::getId, PersonEntity::getFullName, (a, b) -> a));
        return records.stream()
                .map(c -> StaffRecord.of(c, names.getOrDefault(c.getStudentId(), "")))
                .toList();
    }
}

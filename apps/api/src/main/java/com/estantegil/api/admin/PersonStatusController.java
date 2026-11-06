package com.estantegil.api.admin;

import com.estantegil.api.auth.AuthService;
import com.estantegil.api.auth.AuthenticatedUser;
import com.estantegil.api.auth.PersonEntity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** A bibliotecária desativa ou reativa alunos e pessoas da equipe. */
@RestController
@RequestMapping("/api/admin/people")
public class PersonStatusController {
    public record StatusRequest(@NotNull Boolean active) {}

    public record StatusDto(UUID id, boolean active) {}

    private final AuthService auth;

    PersonStatusController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/{id}/active")
    StatusDto setActive(
            @PathVariable UUID id,
            @Valid @RequestBody StatusRequest request,
            @AuthenticationPrincipal AuthenticatedUser actor) {
        PersonEntity person = auth.setActive(id, request.active(), actor);
        return new StatusDto(person.getId(), person.isActive());
    }
}

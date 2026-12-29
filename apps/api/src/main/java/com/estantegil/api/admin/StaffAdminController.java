package com.estantegil.api.admin;

import com.estantegil.api.auth.AccountEntity;
import com.estantegil.api.auth.AccountRepository;
import com.estantegil.api.auth.AuthService;
import com.estantegil.api.auth.PasswordResetTokenRepository;
import com.estantegil.api.auth.PersonEntity;
import com.estantegil.api.auth.PersonRepository;
import com.estantegil.api.auth.Role;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Contas da equipe (monitoria e bibliotecárias). Só a bibliotecária. */
@RestController
@RequestMapping("/api/admin/staff")
public class StaffAdminController {
    public record StaffDto(UUID id, String name, String email, Role role, boolean active, boolean invitePending, boolean inviteExpired) {}

    public record NewStaff(String name, String email, Role role) {}

    /** O link vai só para a bibliotecária, que o entrega quando não há e-mail configurado. */
    public record InviteDto(String inviteLink, boolean emailed) {}

    private final PersonRepository people;
    private final AccountRepository accounts;
    private final PasswordResetTokenRepository tokens;
    private final AuthService auth;
    private final Clock clock;

    StaffAdminController(
            PersonRepository people,
            AccountRepository accounts,
            PasswordResetTokenRepository tokens,
            AuthService auth,
            Clock clock) {
        this.people = people;
        this.accounts = accounts;
        this.tokens = tokens;
        this.auth = auth;
        this.clock = clock;
    }

    @GetMapping
    @Transactional(readOnly = true)
    List<StaffDto> list() {
        List<PersonEntity> staff = people.findByRoleInOrderByFullName(List.of(Role.MONITOR, Role.LIBRARIAN));
        Map<UUID, AccountEntity> byPerson = accounts.findAllByPersonIdIn(staff.stream().map(PersonEntity::getId).toList())
                .stream()
                .collect(Collectors.toMap(AccountEntity::getPersonId, Function.identity()));
        return staff.stream()
                .map(p -> {
                    AccountEntity account = byPerson.get(p.getId());
                    boolean awaiting = account != null && !account.hasLoggedIn();
                    boolean pending = awaiting && tokens.hasPendingInvite(account.getId(), clock.instant());
                    boolean expired = awaiting && tokens.hasExpiredInvite(account.getId(), clock.instant());
                    return new StaffDto(
                            p.getId(), p.getFullName(), account == null ? "" : account.getEmail(), p.getRole(),
                            p.isActive(), pending, expired);
                })
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    InviteDto create(@RequestBody NewStaff request) {
        AuthService.Invite invite = auth.createStaff(request.name(), request.email(), request.role());
        return new InviteDto(invite.link(), invite.emailed());
    }

    @PostMapping("/{id}/invite")
    InviteDto reinvite(@PathVariable UUID id) {
        AuthService.Invite invite = auth.reinvite(id);
        return new InviteDto(invite.link(), invite.emailed());
    }
}

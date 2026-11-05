package com.estantegil.api.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public final class AuthDtos {
    private AuthDtos() {}

    public record IdentityRequest(@NotBlank String registration, @NotNull LocalDate birthDate) {}

    public record RegisterRequest(
            @NotBlank String registration,
            @NotNull LocalDate birthDate,
            @NotBlank String email,
            @NotBlank String password) {}

    public record ForgotRequest(@NotBlank String email) {}

    public record TokenResetRequest(@NotBlank String token, @NotBlank String password) {}

    public record LoginRequest(@NotBlank String email, @NotBlank String password) {}

    public record ResetRequest(
            @NotBlank String registration, @NotNull LocalDate birthDate, @NotBlank String password) {}

    public record UserDto(String id, String name, String detail, String initials, Role role) {
        static UserDto of(AuthenticatedUser u) {
            return new UserDto(u.personId().toString(), u.name(), u.detail(), u.initials(), u.role());
        }

        static UserDto of(PersonEntity p) {
            return new UserDto(p.getId().toString(), p.getFullName(), p.getDetail(), p.getInitials(), p.getRole());
        }
    }

    public record SessionDto(String token, UserDto user) {}

    public record FirstAccessDto(String firstName) {}
}

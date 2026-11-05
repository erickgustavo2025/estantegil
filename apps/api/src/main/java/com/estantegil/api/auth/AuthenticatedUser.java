package com.estantegil.api.auth;

import java.util.UUID;

public record AuthenticatedUser(
        UUID personId, UUID accountId, Role role, String name, String detail, String initials) {}

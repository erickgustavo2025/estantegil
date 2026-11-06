package com.estantegil.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class AuthApiTest extends ApiTestSupport {

    @Test
    void firstAccessConfirmsIdentityWithoutLeakingData() throws Exception {
        post("/api/auth/first-access", Map.of("registration", " 2026-0001 ", "birthDate", "2009-03-14"), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Marina"));
    }

    @Test
    void wrongBirthDateAndUnknownRegistrationGetTheSameAnswer() throws Exception {
        var wrongBirth = post("/api/auth/first-access", Map.of("registration", "20260001", "birthDate", "2009-03-15"), null)
                .andExpect(status().isBadRequest());
        var unknown = post("/api/auth/first-access", Map.of("registration", "99999999", "birthDate", "2009-03-14"), null)
                .andExpect(status().isBadRequest());
        assertThat(body(wrongBirth).get("error")).isEqualTo(body(unknown).get("error"));
    }

    @Test
    void lockoutBlocksEvenTheCorrectDataUntilTheTimeoutPasses() throws Exception {
        for (int i = 0; i < 5; i++) {
            post("/api/auth/first-access", Map.of("registration", "20260001", "birthDate", "2000-01-01"), null)
                    .andExpect(status().isBadRequest());
        }
        post("/api/auth/first-access", Map.of("registration", "20260001", "birthDate", "2009-03-14"), null)
                .andExpect(status().isTooManyRequests());
        clock.advance(Duration.ofMinutes(16));
        post("/api/auth/first-access", Map.of("registration", "20260001", "birthDate", "2009-03-14"), null)
                .andExpect(status().isOk());
    }

    @Test
    void registerCreatesAccountLogsInAndStoresOnlyAHash() throws Exception {
        String token = marina();
        get("/api/me", token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Marina Oliveira"))
                .andExpect(jsonPath("$.role").value("STUDENT"));
        post("/api/auth/login", Map.of("email", "MARINA@exemplo.com", "password", "senha-segura-1"), null)
                .andExpect(status().isOk());
        String stored = jdbc.queryForObject("select password_hash from accounts where email = ?", String.class, "marina@exemplo.com");
        assertThat(stored).startsWith("$2").doesNotContain("senha-segura-1");
        List<String> sessions = jdbc.queryForList("select token_hash from sessions", String.class);
        assertThat(sessions).allSatisfy(hash -> assertThat(hash).isNotEqualTo(token).hasSize(64));
    }

    @Test
    void registerRejectsInvalidDataAndDuplicates() throws Exception {
        post("/api/auth/register", Map.of("registration", "20260001", "birthDate", "2009-03-14",
                "email", "sem-arroba", "password", "senha-segura-1"), null).andExpect(status().isBadRequest());
        post("/api/auth/register", Map.of("registration", "20260001", "birthDate", "2009-03-14",
                "email", "a@b.co", "password", "1234567"), null).andExpect(status().isBadRequest());
        marina();
        post("/api/auth/register", Map.of("registration", "20260001", "birthDate", "2009-03-14",
                "email", "outro@b.co", "password", "senha-segura-1"), null).andExpect(status().isConflict());
        post("/api/auth/register", Map.of("registration", "20260002", "birthDate", "2009-08-02",
                "email", "marina@exemplo.com", "password", "senha-segura-2"), null).andExpect(status().isConflict());
    }

    @Test
    void wrongPasswordAndUnknownEmailLookTheSameAndAreThrottled() throws Exception {
        marina();
        var wrong = post("/api/auth/login", Map.of("email", "marina@exemplo.com", "password", "errada-123"), null)
                .andExpect(status().isUnauthorized());
        var unknown = post("/api/auth/login", Map.of("email", "ninguem@exemplo.com", "password", "errada-123"), null)
                .andExpect(status().isUnauthorized());
        assertThat(body(wrong).get("error")).isEqualTo(body(unknown).get("error"));
        for (int i = 0; i < 4; i++) {
            post("/api/auth/login", Map.of("email", "marina@exemplo.com", "password", "errada-123"), null);
        }
        post("/api/auth/login", Map.of("email", "marina@exemplo.com", "password", "senha-segura-1"), null)
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void resetPasswordRevokesOldSessionsAndChangesTheSecret() throws Exception {
        String old = marina();
        post("/api/auth/reset-password", Map.of("registration", "20260001", "birthDate", "2009-03-14",
                "password", "nova-senha-22"), null).andExpect(status().isNoContent());
        get("/api/me", old).andExpect(status().isUnauthorized());
        post("/api/auth/login", Map.of("email", "marina@exemplo.com", "password", "senha-segura-1"), null)
                .andExpect(status().isUnauthorized());
        post("/api/auth/login", Map.of("email", "marina@exemplo.com", "password", "nova-senha-22"), null)
                .andExpect(status().isOk());
    }

    @Test
    void resetRequiresAnExistingAccountAndCorrectIdentity() throws Exception {
        post("/api/auth/reset-password", Map.of("registration", "20260001", "birthDate", "2009-03-14",
                "password", "nova-senha-22"), null).andExpect(status().isConflict());
        marina();
        post("/api/auth/reset-password", Map.of("registration", "20260001", "birthDate", "2009-01-01",
                "password", "nova-senha-22"), null).andExpect(status().isBadRequest());
    }

    @Test
    void logoutRevokesTheToken() throws Exception {
        String token = marina();
        post("/api/auth/logout", Map.of(), token).andExpect(status().isNoContent());
        get("/api/me", token).andExpect(status().isUnauthorized());
    }

    @Test
    void sessionsExpire() throws Exception {
        String token = marina();
        clock.advance(Duration.ofHours(169));
        get("/api/me", token).andExpect(status().isUnauthorized());
    }

    @Test
    void rolesAreEnforcedOnTheServer() throws Exception {
        get("/api/books", null).andExpect(status().isUnauthorized());
        get("/api/me", "token-inventado").andExpect(status().isUnauthorized());
        String student = marina();
        String staff = staff();
        get("/api/books", student).andExpect(status().isOk());
        get("/api/service/holds", student).andExpect(status().isForbidden());
        get("/api/service/loans", null).andExpect(status().isUnauthorized());
        post("/api/reservations", Map.of("bookId", "alice"), staff).andExpect(status().isForbidden());
        get("/api/loans/mine", staff).andExpect(status().isForbidden());
        get("/api/service/holds", staff).andExpect(status().isOk());
        get("/api/me", staff).andExpect(jsonPath("$.role").value("LIBRARIAN"));
    }

    @Test
    void monitorAttendsButDoesNotManageTheCatalog() throws Exception {
        String monitor = monitor();
        get("/api/me", monitor).andExpect(jsonPath("$.role").value("MONITOR"));
        get("/api/service/holds", monitor).andExpect(status().isOk());
        get("/api/admin/books/dom-casmurro/copies", monitor).andExpect(status().isForbidden());
        get("/api/admin/books/dom-casmurro/copies", marina()).andExpect(status().isForbidden());
    }

    @Test
    void staffCannotBeRegisteredThroughFirstAccess() throws Exception {
        post("/api/auth/register", Map.of("registration", "", "birthDate", "2009-03-14",
                "email", "x@y.co", "password", "senha-segura-1"), null).andExpect(status().isBadRequest());
    }

    @Test
    void resetEndpointNeedsTheConfiguredToken() throws Exception {
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/demo/reset"))
                .andExpect(status().isForbidden());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/demo/reset")
                        .header("X-Demo-Reset-Token", "errado"))
                .andExpect(status().isForbidden());
        marina();
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/demo/reset")
                        .header("X-Demo-Reset-Token", "teste-de-reinicio"))
                .andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("select count(*) from accounts", Integer.class)).isEqualTo(2);
    }

    @Test
    void unknownRoutesAndWrongMethodsAreClientErrorsNotServerFailures() throws Exception {
        String token = marina();
        get("/api/nao-existe", token).andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("Não encontrado."));
        post("/api/books", Map.of(), token).andExpect(status().isMethodNotAllowed());
    }
}

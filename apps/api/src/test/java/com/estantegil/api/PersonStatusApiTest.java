package com.estantegil.api;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.estantegil.api.demo.DemoDataSeeder;
import java.util.Map;
import org.junit.jupiter.api.Test;

class PersonStatusApiTest extends ApiTestSupport {
    String path(Object id) {
        return "/api/admin/people/" + id + "/active";
    }

    @Test
    void deactivatingEndsSessionsAndBlocksEveryWayIn() throws Exception {
        String session = marina();
        String staff = staff();
        post(path(DemoDataSeeder.MARINA), Map.of("active", false), staff)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));
        get("/api/me", session).andExpect(status().isUnauthorized());
        post("/api/auth/login", Map.of("email", "marina@exemplo.com", "password", "senha-segura-1"), null)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Esta conta está desativada. Procure a biblioteca."));
        post("/api/auth/login", Map.of("email", "marina@exemplo.com", "password", "errada-123"), null)
                .andExpect(status().isUnauthorized());
        post("/api/auth/forgot-password", Map.of("email", "marina@exemplo.com"), null)
                .andExpect(status().isAccepted());
        org.assertj.core.api.Assertions.assertThat(mailer.sent).isEmpty();

        post(path(DemoDataSeeder.MARINA), Map.of("active", true), staff).andExpect(status().isOk());
        post("/api/auth/login", Map.of("email", "marina@exemplo.com", "password", "senha-segura-1"), null)
                .andExpect(status().isOk());
    }

    @Test
    void inactiveStudentsCannotDoFirstAccess() throws Exception {
        post(path(DemoDataSeeder.LUIZA), Map.of("active", false), staff()).andExpect(status().isOk());
        post("/api/auth/first-access", Map.of("registration", "20260002", "birthDate", "2009-08-02"), null)
                .andExpect(status().isForbidden());
    }

    @Test
    void theLibrarianCannotLockTheSchoolOut() throws Exception {
        String staff = staff();
        String me = body(get("/api/me", staff)).get("id").asText();
        post(path(me), Map.of("active", false), staff)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("Você não pode desativar a própria conta."));
    }

    @Test
    void onlyTheLibrarianChangesStatus() throws Exception {
        post(path(DemoDataSeeder.MARINA), Map.of("active", false), monitor()).andExpect(status().isForbidden());
        post(path(DemoDataSeeder.MARINA), Map.of("active", false), luiza()).andExpect(status().isForbidden());
        post(path(java.util.UUID.randomUUID()), Map.of("active", false), staff()).andExpect(status().isNotFound());
    }
}

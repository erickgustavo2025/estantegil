package com.estantegil.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.Map;
import org.junit.jupiter.api.Test;

class PasswordResetApiTest extends ApiTestSupport {

    String requestLink(String email) throws Exception {
        post("/api/auth/forgot-password", Map.of("email", email), null).andExpect(status().isAccepted());
        assertThat(mailer.sent).isNotEmpty();
        String link = mailer.sent.get(mailer.sent.size() - 1).link();
        return link.substring(link.indexOf("redefinir=") + "redefinir=".length());
    }

    @Test
    void answersTheSameForUnknownEmailsAndSendsNothing() throws Exception {
        marina();
        var unknown = post("/api/auth/forgot-password", Map.of("email", "ninguem@exemplo.com"), null)
                .andExpect(status().isAccepted());
        var known = post("/api/auth/forgot-password", Map.of("email", "marina@exemplo.com"), null)
                .andExpect(status().isAccepted());
        assertThat(body(unknown)).isEqualTo(body(known));
        assertThat(mailer.sent).hasSize(1);
        assertThat(mailer.sent.get(0).firstName()).isEqualTo("Marina");
        assertThat(mailer.sent.get(0).link()).startsWith("http://localhost:8080/?redefinir=");
    }

    @Test
    void linkWorksOnceRevokesSessionsAndIsStoredOnlyAsHash() throws Exception {
        String session = marina();
        String token = requestLink("MARINA@exemplo.com");
        assertThat(jdbc.queryForList("select token_hash from password_reset_tokens", String.class))
                .allSatisfy(hash -> assertThat(hash).isNotEqualTo(token).hasSize(64));
        post("/api/auth/reset-with-token", Map.of("token", token, "password", "nova-senha-33"), null)
                .andExpect(status().isNoContent());
        get("/api/me", session).andExpect(status().isUnauthorized());
        post("/api/auth/login", Map.of("email", "marina@exemplo.com", "password", "nova-senha-33"), null)
                .andExpect(status().isOk());
        post("/api/auth/reset-with-token", Map.of("token", token, "password", "outra-senha-44"), null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Este link é inválido ou expirou. Peça um novo."));
    }

    @Test
    void linksExpireAndANewOneCancelsTheOld() throws Exception {
        marina();
        String first = requestLink("marina@exemplo.com");
        String second = requestLink("marina@exemplo.com");
        post("/api/auth/reset-with-token", Map.of("token", first, "password", "nova-senha-33"), null)
                .andExpect(status().isBadRequest());
        clock.advance(Duration.ofMinutes(31));
        post("/api/auth/reset-with-token", Map.of("token", second, "password", "nova-senha-33"), null)
                .andExpect(status().isBadRequest());
    }

    @Test
    void weakPasswordKeepsTheLinkUsable() throws Exception {
        marina();
        String token = requestLink("marina@exemplo.com");
        post("/api/auth/reset-with-token", Map.of("token", token, "password", "curta"), null)
                .andExpect(status().isBadRequest());
        post("/api/auth/reset-with-token", Map.of("token", token, "password", "nova-senha-33"), null)
                .andExpect(status().isNoContent());
    }

    @Test
    void requestsAreThrottledPerEmail() throws Exception {
        marina();
        for (int i = 0; i < 7; i++) {
            post("/api/auth/forgot-password", Map.of("email", "marina@exemplo.com"), null)
                    .andExpect(status().isAccepted());
        }
        assertThat(mailer.sent).hasSize(5);
    }
}

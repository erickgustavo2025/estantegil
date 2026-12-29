package com.estantegil.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Duration;
import java.util.Map;
import org.junit.jupiter.api.Test;

class StaffAdminApiTest extends ApiTestSupport {
    static String token(String link) {
        return link.substring(link.indexOf("redefinir=") + "redefinir=".length());
    }

    @Test
    void invitedMonitorChoosesAPasswordAndAttends() throws Exception {
        String staff = staff();
        JsonNode invite = body(post("/api/admin/staff",
                        Map.of("name", "Pedro  Alves", "email", "Pedro@Escola.com", "role", "MONITOR"), staff)
                .andExpect(status().isCreated()));
        assertThat(invite.get("emailed").asBoolean()).isTrue();
        assertThat(mailer.sent).singleElement().satisfies(m -> {
            assertThat(m.invite()).isTrue();
            assertThat(m.email()).isEqualTo("pedro@escola.com");
        });
        post("/api/auth/login", Map.of("email", "pedro@escola.com", "password", "qualquer-coisa"), null)
                .andExpect(status().isUnauthorized());

        JsonNode member = null;
        for (JsonNode m : body(get("/api/admin/staff", staff))) if (m.get("email").asText().equals("pedro@escola.com")) member = m;
        assertThat(member.get("invitePending").asBoolean()).isTrue();
        assertThat(member.get("name").asText()).isEqualTo("Pedro Alves");

        post("/api/auth/reset-with-token", Map.of("token", token(invite.get("inviteLink").asText()),
                "password", "senha-do-pedro"), null).andExpect(status().isNoContent());
        String pedro = tokenOf(post("/api/auth/login",
                Map.of("email", "pedro@escola.com", "password", "senha-do-pedro"), null).andExpect(status().isOk()));
        get("/api/me", pedro).andExpect(jsonPath("$.role").value("MONITOR")).andExpect(jsonPath("$.initials").value("PA"));
        get("/api/service/holds", pedro).andExpect(status().isOk());
        get("/api/admin/staff", pedro).andExpect(status().isForbidden());
    }

    @Test
    void withoutSmtpTheLinkGoesOnlyToTheLibrarianAndExpiresIn72Hours() throws Exception {
        mailer.configured = false;
        JsonNode invite = body(post("/api/admin/staff",
                Map.of("name", "Bia Costa", "email", "bia@escola.com", "role", "LIBRARIAN"), staff()));
        assertThat(invite.get("emailed").asBoolean()).isFalse();
        assertThat(mailer.sent).isEmpty();
        clock.advance(Duration.ofHours(73));
        for (JsonNode member : body(get("/api/admin/staff", staff()))) {
            if (member.get("email").asText().equals("bia@escola.com")) {
                assertThat(member.get("inviteExpired").asBoolean()).isTrue();
                assertThat(member.get("invitePending").asBoolean()).isFalse();
            }
        }
        post("/api/auth/reset-with-token", Map.of("token", token(invite.get("inviteLink").asText()),
                "password", "senha-da-bia"), null).andExpect(status().isBadRequest());
    }

    @Test
    void reinvitingCancelsTheOldLink() throws Exception {
        String staff = staff();
        JsonNode first = body(post("/api/admin/staff",
                Map.of("name", "Caio Reis", "email", "caio@escola.com", "role", "MONITOR"), staff));
        String id = null;
        for (JsonNode m : body(get("/api/admin/staff", staff))) if (m.get("email").asText().equals("caio@escola.com")) id = m.get("id").asText();
        JsonNode second = body(post("/api/admin/staff/" + id + "/invite", Map.of(), staff).andExpect(status().isOk()));
        post("/api/auth/reset-with-token", Map.of("token", token(first.get("inviteLink").asText()),
                "password", "senha-do-caio"), null).andExpect(status().isBadRequest());
        post("/api/auth/reset-with-token", Map.of("token", token(second.get("inviteLink").asText()),
                "password", "senha-do-caio"), null).andExpect(status().isNoContent());
    }

    @Test
    void validatesNewStaff() throws Exception {
        String staff = staff();
        post("/api/admin/staff", Map.of("name", "X", "email", "x@escola.com", "role", "MONITOR"), staff)
                .andExpect(status().isBadRequest());
        post("/api/admin/staff", Map.of("name", "Xavier", "email", "sem-arroba", "role", "MONITOR"), staff)
                .andExpect(status().isBadRequest());
        post("/api/admin/staff", Map.of("name", "Xavier", "email", "x@escola.com", "role", "STUDENT"), staff)
                .andExpect(status().isBadRequest());
        post("/api/admin/staff", Map.of("name", "Xavier", "email", "MONITORIA@estantegil.test", "role", "MONITOR"), staff)
                .andExpect(status().isConflict());
        post("/api/admin/staff", Map.of("name", "Xavier", "email", "x@escola.com", "role", "MONITOR"), monitor())
                .andExpect(status().isForbidden());
    }
}

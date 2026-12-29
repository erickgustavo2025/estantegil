package com.estantegil.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;

class CirculationApiTest extends ApiTestSupport {

    boolean available(String token, String bookId) throws Exception {
        for (JsonNode book : body(get("/api/books", token))) {
            if (book.get("id").asText().equals(bookId)) return book.get("available").asBoolean();
        }
        throw new AssertionError("livro ausente: " + bookId);
    }

    JsonNode reserve(String token, String bookId) throws Exception {
        return body(post("/api/reservations", Map.of("bookId", bookId), token).andExpect(status().isCreated()));
    }

    @Test
    void catalogDoesNotOfferDamagedOrAlreadyHeldCopies() throws Exception {
        String token = marina();
        assertThat(available(token, "mensagem")).isFalse();
        assertThat(available(token, "dom-casmurro")).isTrue();
    }

    @Test
    void reservationBlocksACopyAndHidesInternalFieldsFromStudents() throws Exception {
        String token = marina();
        JsonNode record = reserve(token, "dom-casmurro");
        assertThat(record.get("code").asText()).matches("EG-[A-Z2-9]{8}");
        assertThat(record.get("state").asText()).isEqualTo("RESERVED");
        assertThat(record.has("copyId")).isFalse();
        assertThat(record.has("studentName")).isFalse();
        assertThat(record.has("studentRegistration")).isFalse();
        assertThat(record.has("studentDetail")).isFalse();
        assertThat(available(token, "dom-casmurro")).isTrue(); // sobra uma cópia
        reserve(luiza(), "dom-casmurro");
        assertThat(available(token, "dom-casmurro")).isFalse();
    }

    @Test
    void cancelReleasesTheCopyButOnlyForTheOwner() throws Exception {
        String marina = marina();
        String luiza = luiza();
        JsonNode record = reserve(marina, "dom-casmurro");
        reserve(luiza, "dom-casmurro");
        String id = record.get("id").asText();
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/reservations/" + id)
                        .header("Authorization", "Bearer " + luiza))
                .andExpect(status().isNotFound());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/reservations/" + id)
                        .header("Authorization", "Bearer " + marina))
                .andExpect(status().isNoContent());
        assertThat(available(marina, "dom-casmurro")).isTrue();
    }

    @Test
    void limitsActiveItemsAndRefusesTheSameBookTwice() throws Exception {
        String token = marina(); // já tem o Pequeno Príncipe emprestado
        post("/api/reservations", Map.of("bookId", "pequeno-principe"), token).andExpect(status().isConflict());
        reserve(token, "dom-casmurro");
        post("/api/reservations", Map.of("bookId", "cortico"), token)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("2 livros")));
        assertThat(jdbc.queryForObject(
                        "select count(*) from circulation where student_id = ? and state in ('RESERVED','BORROWED')",
                        Integer.class, com.estantegil.api.demo.DemoDataSeeder.MARINA))
                .isEqualTo(2);
    }

    @Test
    void policyIsExposedToAuthenticatedUsersOnly() throws Exception {
        get("/api/policy", null).andExpect(status().isUnauthorized());
        get("/api/policy", marina())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.maxActive").value(2))
                .andExpect(jsonPath("$.loanDays").value(7))
                .andExpect(jsonPath("$.holdHours").value(24));
    }

    @Test
    void unknownBookIs404() throws Exception {
        post("/api/reservations", Map.of("bookId", "nao-existe"), marina()).andExpect(status().isNotFound());
    }

    @Test
    void expiredHoldFreesTheCopyAndCannotBePickedUp() throws Exception {
        String token = marina();
        String staff = staff();
        JsonNode luizaHold = body(get("/api/service/lookup?code=EG-LUIZA1", staff));
        clock.advance(Duration.ofHours(25));
        assertThat(available(token, "mensagem")).isTrue();
        post("/api/service/circulation/" + luizaHold.get("id").asText() + "/checkout", Map.of(), staff)
                .andExpect(status().isConflict());
        get("/api/service/lookup?code=EG-LUIZA1", staff).andExpect(status().isNotFound());
    }

    @Test
    void checkoutStartsTheLoanOnceAndLookupAcceptsLowercaseAndSpaces() throws Exception {
        String staff = staff();
        JsonNode record = body(get("/api/service/lookup?code= eg-luiza1 ", staff).andExpect(status().isOk()));
        assertThat(record.get("studentName").asText()).isEqualTo("Luiza Santos");
        assertThat(record.get("studentRegistration").asText()).isNotBlank();
        assertThat(record.get("studentDetail").asText()).isNotBlank();
        assertThat(record.has("birthDate")).isFalse();
        String id = record.get("id").asText();
        JsonNode borrowed = body(post("/api/service/circulation/" + id + "/checkout", Map.of(), staff)
                .andExpect(status().isOk()));
        assertThat(borrowed.get("state").asText()).isEqualTo("BORROWED");
        assertThat(Instant.parse(borrowed.get("dueAt").asText()))
                .isEqualTo(MutableClock.START.plus(Duration.ofDays(7)));
        post("/api/service/circulation/" + id + "/checkout", Map.of(), staff).andExpect(status().isConflict());
    }

    @Test
    void damagedReturnTakesTheCopyOutAndNormalReturnReleasesIt() throws Exception {
        String staff = staff();
        String student = marina();
        JsonNode loan = body(get("/api/service/lookup?code=EG-MARINA", staff));
        String id = loan.get("id").asText();
        post("/api/service/circulation/" + id + "/return", Map.of("damaged", false), staff).andExpect(status().isOk());
        assertThat(available(student, "pequeno-principe")).isTrue();
        post("/api/service/circulation/" + id + "/return", Map.of("damaged", false), staff).andExpect(status().isConflict());
        get("/api/service/lookup?code=EG-MARINA", staff).andExpect(status().isNotFound());

        JsonNode hold = reserve(student, "dom-casmurro");
        post("/api/service/circulation/" + hold.get("id").asText() + "/checkout", Map.of(), staff).andExpect(status().isOk());
        post("/api/service/circulation/" + hold.get("id").asText() + "/return", Map.of("damaged", true), staff)
                .andExpect(status().isOk());
        String copyId = jdbc.queryForObject(
                "select copy_id from circulation where id = ?::uuid", String.class, hold.get("id").asText());
        assertThat(jdbc.queryForObject("select condition from copies where id = ?", String.class, copyId))
                .isEqualTo("DAMAGED");
    }

    @Test
    void studentSeesOnlyOwnItemsAndStaffSeesTheQueues() throws Exception {
        String student = marina();
        String staff = staff();
        JsonNode mine = body(get("/api/loans/mine", student));
        assertThat(mine).hasSize(1);
        assertThat(mine.get(0).get("bookId").asText()).isEqualTo("pequeno-principe");
        JsonNode holds = body(get("/api/service/holds", staff));
        assertThat(holds).hasSize(1);
        assertThat(holds.get(0).get("studentName").asText()).isEqualTo("Luiza Santos");
        assertThat(holds.get(0).get("copyId").asText()).isEqualTo("mensagem-01");
        assertThat(body(get("/api/service/loans", staff))).hasSize(1);
    }
}

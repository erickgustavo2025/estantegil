package com.estantegil.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

/** Exemplar reservado que é marcado como danificado: a reserva muda de exemplar ou é cancelada. */
class DamagedCopyApiTest extends ApiTestSupport {

    ResultActions damage(String copyId, String staff) throws Exception {
        return post("/api/admin/copies/" + copyId + "/condition", Map.of("condition", "DAMAGED"), staff);
    }

    Map<String, Object> hold(String code) {
        return jdbc.queryForMap("select copy_id, state from circulation where code = ?", code);
    }

    /** Nenhuma reserva aberta pode apontar para um exemplar danificado. */
    int holdsOnDamagedCopies() {
        return jdbc.queryForObject(
                "select count(*) from circulation c join copies e on e.id = c.copy_id"
                        + " where c.state = 'RESERVED' and e.condition = 'DAMAGED'",
                Integer.class);
    }

    List<Integer> together(List<Callable<ResultActions>> jobs) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(jobs.size());
        try {
            List<Integer> statuses = new ArrayList<>();
            for (Future<ResultActions> f : pool.invokeAll(jobs)) {
                statuses.add(f.get().andReturn().getResponse().getStatus());
            }
            return statuses;
        } finally {
            pool.shutdown();
        }
    }

    @Test
    void withAnotherCopyTheReservationMovesAndKeepsItsCode() throws Exception {
        String student = marina();
        String staff = staff();
        String code = body(post("/api/reservations", Map.of("bookId", "dom-casmurro"), student)).get("code").asText();
        assertThat(hold(code)).containsEntry("copy_id", "dom-casmurro-01");

        damage("dom-casmurro-01", staff)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DAMAGED"))
                .andExpect(jsonPath("$.reservation").value("MOVED"));
        assertThat(hold(code)).containsEntry("copy_id", "dom-casmurro-02").containsEntry("state", "RESERVED");
        get("/api/loans/canceled", student).andExpect(jsonPath("$.length()").value(0));

        String id = body(get("/api/service/lookup?code=" + code, staff)).get("id").asText();
        post("/api/service/circulation/" + id + "/checkout", Map.of(), staff).andExpect(status().isOk());
    }

    @Test
    void withoutAnotherCopyTheReservationIsCanceledAndTheStudentIsTold() throws Exception {
        String luiza = luiza(); // já reservou mensagem-01; mensagem-02 está danificado
        String staff = staff();
        damage("mensagem-01", staff).andExpect(jsonPath("$.reservation").value("CANCELED"));
        assertThat(hold("EG-LUIZA1")).containsEntry("state", "CANCELED");
        get("/api/loans/mine", luiza).andExpect(jsonPath("$.length()").value(0));
        get("/api/loans/canceled", luiza)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].bookId").value("mensagem"));
        get("/api/loans/canceled", marina()).andExpect(jsonPath("$.length()").value(0));

        post("/api/admin/copies/mensagem-02/condition", Map.of("condition", "GOOD"), staff)
                .andExpect(jsonPath("$.reservation").isEmpty());
        post("/api/reservations", Map.of("bookId", "mensagem"), luiza).andExpect(status().isCreated());
        get("/api/loans/canceled", luiza).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void theNoticeLeavesAfterAWeek() throws Exception {
        damage("mensagem-01", staff());
        clock.advance(Duration.ofDays(8));
        get("/api/loans/canceled", luiza()).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void aFreeOrLoanedCopyHasNoReservationToMove() throws Exception {
        String staff = staff();
        damage("dom-casmurro-01", staff).andExpect(status().isOk()).andExpect(jsonPath("$.reservation").isEmpty());
        damage("pequeno-principe-01", staff).andExpect(status().isOk()).andExpect(jsonPath("$.reservation").isEmpty());
        assertThat(hold("EG-MARINA")).containsEntry("state", "BORROWED");
        damage("nao-existe-01", staff).andExpect(status().isNotFound());
    }

    @Test
    void damagingBothCopiesAtOnceNeverLeavesAHoldOnABrokenCopy() throws Exception {
        String student = marina();
        String staff = staff();
        String code = body(post("/api/reservations", Map.of("bookId", "dom-casmurro"), student)).get("code").asText();
        assertThat(together(List.of(
                        () -> damage("dom-casmurro-01", staff), () -> damage("dom-casmurro-02", staff))))
                .containsOnly(200);
        assertThat(hold(code)).containsEntry("state", "CANCELED");
        assertThat(holdsOnDamagedCopies()).isZero();
    }

    @Test
    void reservingWhileACopyIsDamagedNeverLeavesAHoldOnABrokenCopy() throws Exception {
        String marina = marina();
        String luiza = luiza();
        String staff = staff();
        List<Integer> statuses = together(List.of(
                () -> damage("dom-casmurro-01", staff),
                () -> post("/api/reservations", Map.of("bookId", "dom-casmurro"), marina),
                () -> post("/api/reservations", Map.of("bookId", "dom-casmurro"), luiza)));
        assertThat(statuses.get(0)).isEqualTo(200);
        assertThat(statuses.subList(1, 3)).allMatch(s -> s == 201 || s == 409);
        assertThat(holdsOnDamagedCopies()).isZero();
    }
}

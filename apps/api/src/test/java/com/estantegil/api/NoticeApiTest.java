package com.estantegil.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

class NoticeApiTest extends ApiTestSupport {

    @Test
    void everyoneReadsTheBoardNewestFirst() throws Exception {
        get("/api/notices", null).andExpect(status().isUnauthorized());
        get("/api/notices", marina())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].kind").value("RECOMMENDATION"))
                .andExpect(jsonPath("$[0].authorName").value("Monitoria da biblioteca"));
    }

    @Test
    void monitorPublishesAndTheNoticeComesFirst() throws Exception {
        String monitor = monitor();
        clock.advance(Duration.ofMinutes(5));
        post("/api/notices", Map.of("kind", "GENERAL", "title", "  Biblioteca fechada na sexta  ",
                        "body", "Voltamos na segunda, às 7h."), monitor)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Biblioteca fechada na sexta"));
        get("/api/notices", marina()).andExpect(jsonPath("$[0].title").value("Biblioteca fechada na sexta"));
    }

    @Test
    void studentsCannotPublishOrDelete() throws Exception {
        String student = marina();
        post("/api/notices", Map.of("kind", "GENERAL", "title", "Oi", "body", "Teste"), student)
                .andExpect(status().isForbidden());
        String id = body(get("/api/notices", student)).get(0).get("id").asText();
        mvc.perform(MockMvcRequestBuilders.delete("/api/notices/" + id).header("Authorization", "Bearer " + student))
                .andExpect(status().isForbidden());
    }

    @Test
    void rejectsEmptyOrLongTextAndUnknownKinds() throws Exception {
        String staff = staff();
        post("/api/notices", Map.of("kind", "GENERAL", "title", "   ", "body", "Texto"), staff)
                .andExpect(status().isBadRequest());
        post("/api/notices", Map.of("kind", "GENERAL", "title", "Título", "body", "x".repeat(1001)), staff)
                .andExpect(status().isBadRequest());
        post("/api/notices", Map.of("kind", "PROPAGANDA", "title", "Título", "body", "Texto"), staff)
                .andExpect(status().isBadRequest());
    }

    @Test
    void staffRemovesANotice() throws Exception {
        String staff = staff();
        String id = body(get("/api/notices", staff)).get(0).get("id").asText();
        mvc.perform(MockMvcRequestBuilders.delete("/api/notices/" + id).header("Authorization", "Bearer " + staff))
                .andExpect(status().isNoContent());
        assertThat(body(get("/api/notices", staff))).hasSize(1);
        mvc.perform(MockMvcRequestBuilders.delete("/api/notices/" + id).header("Authorization", "Bearer " + staff))
                .andExpect(status().isNotFound());
    }
}

package com.estantegil.api;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/** Pedido malfeito é erro de quem pediu (400), nunca falha do servidor (500). */
class InvalidRequestApiTest extends ApiTestSupport {
    private static final String MESSAGE = "Confira os campos e tente novamente.";

    private ResultActions getWith(String path, String name, String value, String token) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.get(path)
                .param(name, value)
                .header("Authorization", "Bearer " + token));
    }

    @Test
    void missingParameterIsABadRequest() throws Exception {
        get("/api/service/lookup", staff())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value(MESSAGE));
    }

    @Test
    void nullCharacterInAParameterStopsBeforeTheDatabase() throws Exception {
        String staff = staff();
        getWith("/api/admin/students", "q", "Ana\0", staff)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value(MESSAGE));
        getWith("/api/service/lookup", "code", "EG-\0", staff).andExpect(status().isBadRequest());
        getWith("/api/admin/students", "q", "Marina", staff)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].registration").value("20260001"));
    }

    @Test
    void nullCharacterInTheBodyStopsBeforeTheDatabase() throws Exception {
        post("/api/auth/login", Map.of("email", "ana\0@exemplo.com", "password", "senha-qualquer"), null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value(MESSAGE));
        post("/api/reservations", Map.of("bookId", "dom-casmurro\0"), marina())
                .andExpect(status().isBadRequest());
    }
}

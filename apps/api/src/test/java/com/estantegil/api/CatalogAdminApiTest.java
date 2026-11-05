package com.estantegil.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;

class CatalogAdminApiTest extends ApiTestSupport {

    Map<String, Object> book(String title) {
        Map<String, Object> book = new HashMap<>();
        book.put("title", title);
        book.put("author", "Clarice Lispector");
        book.put("category", "Literatura brasileira");
        book.put("description", "Macabéa chega ao Rio de Janeiro.");
        book.put("year", 1977);
        book.put("pages", 88);
        book.put("copies", 2);
        return book;
    }

    JsonNode catalogEntry(String token, String id) throws Exception {
        for (JsonNode b : body(get("/api/books", token))) if (b.get("id").asText().equals(id)) return b;
        return null;
    }

    @Test
    void librarianCreatesABookThatStudentsCanReserve() throws Exception {
        String staff = staff();
        post("/api/admin/books", book("A Hora da Estrela"), staff)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("a-hora-da-estrela"))
                .andExpect(jsonPath("$.copies").value(2));
        post("/api/admin/books", book("A Hora da Estrela"), staff)
                .andExpect(jsonPath("$.id").value("a-hora-da-estrela-2"));
        String student = marina();
        JsonNode entry = catalogEntry(student, "a-hora-da-estrela");
        assertThat(entry.get("available").asBoolean()).isTrue();
        assertThat(entry.get("cover").isNull()).isTrue();
        post("/api/reservations", Map.of("bookId", "a-hora-da-estrela"), student).andExpect(status().isCreated());
    }

    @Test
    void rejectsInvalidBooks() throws Exception {
        String staff = staff();
        Map<String, Object> noTitle = book("  ");
        post("/api/admin/books", noTitle, staff).andExpect(status().isBadRequest());
        Map<String, Object> badCategory = book("Livro");
        badCategory.put("category", "Autoajuda");
        post("/api/admin/books", badCategory, staff).andExpect(status().isBadRequest());
        Map<String, Object> tooMany = book("Livro");
        tooMany.put("copies", 21);
        post("/api/admin/books", tooMany, staff).andExpect(status().isBadRequest());
        Map<String, Object> future = book("Livro");
        future.put("year", 3000);
        post("/api/admin/books", future, staff).andExpect(status().isBadRequest());
    }

    @Test
    void copiesShowTheirStatusForTheLibrarian() throws Exception {
        JsonNode list = body(get("/api/admin/books/mensagem/copies", staff()).andExpect(status().isOk()));
        assertThat(list.get(0).get("id").asText()).isEqualTo("mensagem-01");
        assertThat(list.get(0).get("status").asText()).isEqualTo("RESERVED");
        assertThat(list.get(1).get("status").asText()).isEqualTo("DAMAGED");
        get("/api/admin/books/nao-existe/copies", staff()).andExpect(status().isNotFound());
    }

    @Test
    void repairingAndAddingCopiesChangesAvailability() throws Exception {
        String staff = staff();
        String student = marina();
        assertThat(catalogEntry(student, "mensagem").get("available").asBoolean()).isFalse();
        post("/api/admin/copies/mensagem-02/condition", Map.of("condition", "GOOD"), staff)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("AVAILABLE"));
        assertThat(catalogEntry(student, "mensagem").get("available").asBoolean()).isTrue();

        post("/api/admin/copies/mensagem-02/condition", Map.of("condition", "DAMAGED"), staff)
                .andExpect(jsonPath("$.status").value("DAMAGED"));
        post("/api/admin/books/mensagem/copies", Map.of(), staff)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("mensagem-03"));
        assertThat(catalogEntry(student, "mensagem").get("available").asBoolean()).isTrue();
    }

    @Test
    void onlyTheLibrarianManagesTheCatalog() throws Exception {
        post("/api/admin/books", book("Livro"), monitor()).andExpect(status().isForbidden());
        post("/api/admin/copies/mensagem-02/condition", Map.of("condition", "GOOD"), marina())
                .andExpect(status().isForbidden());
    }
}

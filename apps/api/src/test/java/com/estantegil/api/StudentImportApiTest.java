package com.estantegil.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import org.junit.jupiter.api.Test;

class StudentImportApiTest extends ApiTestSupport {
    static final String CSV = "matricula;nome;nascimento;turma\n"
            + "20260001;Marina Oliveira Costa;14/03/2009;2º ano · DS\n"
            + "20260101;Ana Souza;05/04/2010;1º ano A\n";

    int students() {
        return jdbc.queryForObject("select count(*) from persons where role = 'STUDENT'", Integer.class);
    }

    @Test
    void previewChangesNothingAndApplyCreatesAndUpdates() throws Exception {
        String staff = staff();
        post("/api/admin/students/import", Map.of("csv", CSV), staff)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applied").value(false))
                .andExpect(jsonPath("$.created").value(1))
                .andExpect(jsonPath("$.updated").value(1))
                .andExpect(jsonPath("$.unchanged").value(0));
        assertThat(students()).isEqualTo(2);

        post("/api/admin/students/import?apply=true", Map.of("csv", CSV), staff)
                .andExpect(jsonPath("$.applied").value(true));
        assertThat(students()).isEqualTo(3);
        post("/api/admin/students/import", Map.of("csv", CSV), staff)
                .andExpect(jsonPath("$.unchanged").value(2));

        // A aluna nova já consegue fazer o primeiro acesso.
        post("/api/auth/first-access", Map.of("registration", "20260101", "birthDate", "2010-04-05"), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Ana"));
    }

    @Test
    void anyBadLineBlocksTheWholeImport() throws Exception {
        String csv = CSV + "20260102;Bruno;99/99/2010;1A\n";
        post("/api/admin/students/import?apply=true", Map.of("csv", csv), staff())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applied").value(false))
                .andExpect(jsonPath("$.errors[0].line").value(4));
        assertThat(students()).isEqualTo(2);
    }

    @Test
    void searchesAccentsAndPagesWithinClassroom() throws Exception {
        String staff = staff();
        var csv = new StringBuilder("matricula;nome;nascimento;turma\n");
        for (int i = 0; i < 52; i++) {
            csv.append(30000 + i).append(";João ").append(i).append(";01/01/2010;A\n");
        }
        post("/api/admin/students/import?apply=true", Map.of("csv", csv.toString()), staff)
                .andExpect(status().isOk());
        var page = body(get("/api/admin/students?q=JOAO&classroom=A&page=1", staff));
        assertThat(page.get("matched").asInt()).isEqualTo(52);
        assertThat(page.get("items")).hasSize(2);
        assertThat(body(get("/api/admin/students?q=joao&classroom=B", staff)).get("items")).isEmpty();
    }

    @Test
    void listingSearchesByNameOrRegistrationWithoutBirthDates() throws Exception {
        String staff = staff();
        marina();
        var page = body(get("/api/admin/students?q=marina", staff).andExpect(status().isOk()));
        assertThat(page.get("total").asInt()).isEqualTo(2);
        assertThat(page.get("items")).hasSize(1);
        assertThat(page.get("items").get(0).get("hasAccount").asBoolean()).isTrue();
        assertThat(page.get("items").get(0).has("birthDate")).isFalse();
        assertThat(body(get("/api/admin/students?q=20260002", staff)).get("items").get(0).get("name").asText())
                .isEqualTo("Luiza Santos");
    }

    @Test
    void onlyTheLibrarianImports() throws Exception {
        post("/api/admin/students/import", Map.of("csv", CSV), monitor()).andExpect(status().isForbidden());
        get("/api/admin/students", luiza()).andExpect(status().isForbidden());
        post("/api/admin/students/import", Map.of("csv", "x".repeat(1_000_001)), staff())
                .andExpect(status().isPayloadTooLarge());
    }
}

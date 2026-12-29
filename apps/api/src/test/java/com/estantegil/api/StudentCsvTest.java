package com.estantegil.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.estantegil.api.admin.StudentCsv;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class StudentCsvTest {
    static final LocalDate TODAY = LocalDate.of(2026, 10, 22);

    @Test
    void readsSemicolonFilesFromSpreadsheetsWithAccentsAndQuotes() {
        var result = StudentCsv.parse("﻿Matrícula;Nome completo;Data de nascimento;Turma\r\n"
                + "2026-0101;\"Souza; Ana\";05/04/2010;1º ano A\r\n"
                + "\r\n"
                + "20260102;  Bruno   Lima ;2010-12-31;\r\n", TODAY);
        assertThat(result.errors()).isEmpty();
        assertThat(result.rows()).hasSize(2);
        assertThat(result.rows().get(0).registration()).isEqualTo("20260101");
        assertThat(result.rows().get(0).name()).isEqualTo("Souza; Ana");
        assertThat(result.rows().get(0).birthDate()).isEqualTo(LocalDate.of(2010, 4, 5));
        assertThat(result.rows().get(1).name()).isEqualTo("Bruno Lima");
        assertThat(result.rows().get(1).classroom()).isEmpty();
    }

    @Test
    void acceptsSpreadsheetPaste() {
        var result = StudentCsv.parse("Matrícula\tNome\tNascimento\tTurma\n"
                + "20260102\tAna Souza\t05/04/2010\t1º ano A", TODAY);
        assertThat(result.errors()).isEmpty();
        assertThat(result.rows().get(0).classroom()).isEqualTo("1º ano A");
    }

    @Test
    void acceptsCommasAndReportsEachBadLineWithoutPersonalData() {
        var result = StudentCsv.parse("matricula,nome,nascimento\n"
                + "12,Ana,01/01/2010\n"
                + "20260103,,01/01/2010\n"
                + "20260104,Caio,31/02/2010\n"
                + "20260105,Duda,01/01/2030\n"
                + "20260106,Eva,01/01/2010\n"
                + "20260106,Eva de novo,01/01/2010\n", TODAY);
        assertThat(result.rows()).hasSize(1);
        assertThat(result.errors()).extracting(StudentCsv.LineError::line).containsExactly(2, 3, 4, 5, 7);
        assertThat(result.errors().get(4).message()).contains("linha 6");
        assertThat(result.errors()).allSatisfy(e -> assertThat(e.message()).doesNotContain("Eva", "Caio", "2010"));
    }

    @Test
    void requiresTheMandatoryColumns() {
        var result = StudentCsv.parse("nome;turma\nAna;1A\n", TODAY);
        assertThat(result.rows()).isEmpty();
        assertThat(result.errors().get(0).message()).contains("matrícula, nome e nascimento");
        assertThat(StudentCsv.parse("   \n", TODAY).errors().get(0).message()).contains("vazio");
    }

    @Test
    void initialsUseFirstAndLastName() {
        assertThat(StudentCsv.initials("ana maria souza")).isEqualTo("AS");
        assertThat(StudentCsv.initials("Bruno")).isEqualTo("B");
    }
}

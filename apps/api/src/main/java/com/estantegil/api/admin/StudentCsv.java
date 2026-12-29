package com.estantegil.api.admin;

import java.text.Normalizer;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Lê a lista de alunos exportada pela secretaria (CSV com tabulação, ";" ou ","). Colunas obrigatórias:
 * matrícula, nome e nascimento; "turma" é opcional. Datas em dd/mm/aaaa ou aaaa-mm-dd.
 * As mensagens de erro citam só a linha e o problema, nunca os dados da pessoa.
 */
public final class StudentCsv {
    static final int MAX_ROWS = 5000;
    private static final Pattern BR_DATE = Pattern.compile("(\\d{1,2})/(\\d{1,2})/(\\d{4})");
    private static final Pattern ISO_DATE = Pattern.compile("(\\d{4})-(\\d{2})-(\\d{2})");

    public record Row(int line, String registration, String name, LocalDate birthDate, String classroom) {}

    public record LineError(int line, String message) {}

    public record Result(List<Row> rows, List<LineError> errors) {}

    private StudentCsv() {}

    public static Result parse(String text, LocalDate today) {
        List<Row> rows = new ArrayList<>();
        List<LineError> errors = new ArrayList<>();
        String[] lines = text.replace("﻿", "").split("\\r?\\n", -1);
        int headerIndex = 0;
        while (headerIndex < lines.length && lines[headerIndex].isBlank()) headerIndex++;
        if (headerIndex == lines.length) {
            errors.add(new LineError(0, "O arquivo está vazio."));
            return new Result(rows, errors);
        }
        String heading = lines[headerIndex];
        char separator = heading.contains("\t") ? '\t' : heading.contains(";") ? ';' : ',';
        List<String> header = split(lines[headerIndex], separator);
        Map<String, Integer> columns = new HashMap<>();
        for (int i = 0; i < header.size(); i++) columns.putIfAbsent(normalize(header.get(i)), i);
        Integer reg = find(columns, "matricula");
        Integer name = find(columns, "nome", "nome completo", "aluno", "aluna");
        Integer birth = find(columns, "nascimento", "data de nascimento", "data nascimento", "data_nascimento");
        Integer classroom = find(columns, "turma", "serie", "classe");
        if (reg == null || name == null || birth == null) {
            errors.add(new LineError(headerIndex + 1,
                    "O cabeçalho precisa ter as colunas matrícula, nome e nascimento."));
            return new Result(rows, errors);
        }

        Map<String, Integer> seen = new HashMap<>();
        for (int i = headerIndex + 1; i < lines.length; i++) {
            if (lines[i].isBlank()) continue;
            int line = i + 1;
            if (rows.size() + errors.size() >= MAX_ROWS) {
                errors.add(new LineError(line, "O arquivo passa de " + MAX_ROWS + " alunos. Divida em partes."));
                break;
            }
            List<String> cells = split(lines[i], separator);
            String registration = cell(cells, reg).replaceAll("\\D", "");
            String fullName = cell(cells, name).replaceAll("\\s+", " ").strip();
            String rawBirth = cell(cells, birth).strip();
            String group = classroom == null ? "" : cell(cells, classroom).replaceAll("\\s+", " ").strip();

            if (registration.length() < 4 || registration.length() > 20) {
                errors.add(new LineError(line, "Matrícula inválida: use de 4 a 20 dígitos."));
                continue;
            }
            if (fullName.length() < 2 || fullName.length() > 120) {
                errors.add(new LineError(line, "Nome ausente ou longo demais (até 120 caracteres)."));
                continue;
            }
            LocalDate birthDate = date(rawBirth);
            if (birthDate == null || birthDate.getYear() < 1900 || birthDate.isAfter(today)) {
                errors.add(new LineError(line, "Data de nascimento inválida: use dd/mm/aaaa."));
                continue;
            }
            if (group.length() > 60) {
                errors.add(new LineError(line, "Turma longa demais (até 60 caracteres)."));
                continue;
            }
            Integer previous = seen.putIfAbsent(registration, line);
            if (previous != null) {
                errors.add(new LineError(line, "Matrícula repetida (também na linha " + previous + ")."));
                continue;
            }
            rows.add(new Row(line, registration, fullName, birthDate, group));
        }
        if (rows.isEmpty() && errors.isEmpty()) errors.add(new LineError(0, "Nenhum aluno encontrado no arquivo."));
        return new Result(rows, errors);
    }

    public static String initials(String fullName) {
        String[] parts = fullName.strip().split(" ");
        String first = parts[0].substring(0, 1);
        String last = parts.length > 1 ? parts[parts.length - 1].substring(0, 1) : "";
        return (first + last).toUpperCase(Locale.ROOT);
    }

    private static LocalDate date(String value) {
        try {
            Matcher br = BR_DATE.matcher(value);
            if (br.matches()) {
                return LocalDate.of(Integer.parseInt(br.group(3)), Integer.parseInt(br.group(2)), Integer.parseInt(br.group(1)));
            }
            Matcher iso = ISO_DATE.matcher(value);
            if (iso.matches()) {
                return LocalDate.of(Integer.parseInt(iso.group(1)), Integer.parseInt(iso.group(2)), Integer.parseInt(iso.group(3)));
            }
        } catch (DateTimeException e) {
            return null;
        }
        return null;
    }

    private static Integer find(Map<String, Integer> columns, String... names) {
        for (String n : names) {
            Integer index = columns.get(n);
            if (index != null) return index;
        }
        return null;
    }

    private static String cell(List<String> cells, int index) {
        return index < cells.size() ? cells.get(index) : "";
    }

    static String normalize(String value) {
        return Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('_', ' ')
                .strip()
                .toLowerCase(Locale.ROOT);
    }

    /** Divide uma linha respeitando aspas ("Silva; Maria" vira um campo só). */
    static List<String> split(String line, char separator) {
        List<String> cells = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean quoted = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (quoted) {
                if (c == '"' && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    current.append('"');
                    i++;
                } else if (c == '"') {
                    quoted = false;
                } else {
                    current.append(c);
                }
            } else if (c == '"') {
                quoted = true;
            } else if (c == separator) {
                cells.add(current.toString());
                current.setLength(0);
            } else {
                current.append(c);
            }
        }
        cells.add(current.toString());
        return cells;
    }
}

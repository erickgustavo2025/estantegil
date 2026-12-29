package com.estantegil.api.circulation;

import com.estantegil.api.auth.PersonEntity;
import java.time.Instant;
import java.util.UUID;

public final class CirculationDtos {
    private CirculationDtos() {}

    /** O aluno vê apenas o próprio registro, sem o exemplar interno. */
    public record StudentRecord(
            UUID id,
            String code,
            String bookId,
            CirculationState state,
            Instant createdAt,
            Instant expiresAt,
            Instant dueAt) {
        static StudentRecord of(CirculationEntity c) {
            return new StudentRecord(
                    c.getId(), c.getCode(), c.getBookId(), c.getState(), c.getCreatedAt(), c.getExpiresAt(), c.getDueAt());
        }
    }

    /** A equipe vê o aluno e o exemplar para conferir a entrega. */
    public record StaffRecord(
            UUID id,
            String code,
            String studentName,
            String studentDetail,
            String studentRegistration,
            String bookId,
            String copyId,
            CirculationState state,
            Instant createdAt,
            Instant expiresAt,
            Instant dueAt) {
        static StaffRecord of(CirculationEntity c, PersonEntity student) {
            return new StaffRecord(
                    c.getId(),
                    c.getCode(),
                    student == null ? "" : student.getFullName(),
                    student == null ? "" : student.getDetail(),
                    student == null ? "" : student.getRegistration(),
                    c.getBookId(),
                    c.getCopyId(),
                    c.getState(),
                    c.getCreatedAt(),
                    c.getExpiresAt(),
                    c.getDueAt());
        }
    }

    public record ReserveRequest(@jakarta.validation.constraints.NotBlank String bookId) {}

    public record ReturnRequest(boolean damaged) {}
}

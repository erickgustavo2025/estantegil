package com.estantegil.api.circulation;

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

    /** Reserva que a biblioteca cancelou porque o exemplar foi retirado de circulação. */
    public record CanceledHold(UUID id, String bookId, Instant canceledAt) {
        static CanceledHold of(CirculationEntity c) {
            return new CanceledHold(c.getId(), c.getBookId(), c.getClosedAt());
        }
    }

    /** A equipe vê o aluno e o exemplar para conferir a entrega. */
    public record StaffRecord(
            UUID id,
            String code,
            String studentName,
            String bookId,
            String copyId,
            CirculationState state,
            Instant createdAt,
            Instant expiresAt,
            Instant dueAt) {
        static StaffRecord of(CirculationEntity c, String studentName) {
            return new StaffRecord(
                    c.getId(),
                    c.getCode(),
                    studentName,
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

package com.estantegil.api.circulation;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "circulation")
public class CirculationEntity {
    @Id
    private UUID id;

    private String code;

    @Column(name = "student_id")
    private UUID studentId;

    @Column(name = "copy_id")
    private String copyId;

    @Column(name = "book_id")
    private String bookId;

    @Enumerated(EnumType.STRING)
    private CirculationState state;

    @Column(name = "created_at")
    private Instant createdAt;

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(name = "due_at")
    private Instant dueAt;

    @Column(name = "closed_at")
    private Instant closedAt;

    @Column(name = "canceled_by_library")
    private boolean canceledByLibrary;

    protected CirculationEntity() {}

    public CirculationEntity(
            UUID id,
            String code,
            UUID studentId,
            String copyId,
            String bookId,
            CirculationState state,
            Instant createdAt,
            Instant expiresAt,
            Instant dueAt) {
        this.id = id;
        this.code = code;
        this.studentId = studentId;
        this.copyId = copyId;
        this.bookId = bookId;
        this.state = state;
        this.createdAt = createdAt;
        this.expiresAt = expiresAt;
        this.dueAt = dueAt;
    }

    public UUID getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public UUID getStudentId() {
        return studentId;
    }

    public String getCopyId() {
        return copyId;
    }

    public String getBookId() {
        return bookId;
    }

    public CirculationState getState() {
        return state;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getDueAt() {
        return dueAt;
    }

    public void borrow(Instant dueAt) {
        this.state = CirculationState.BORROWED;
        this.dueAt = dueAt;
    }

    public Instant getClosedAt() {
        return closedAt;
    }

    /** A reserva continua com o mesmo código, em outro exemplar da obra. */
    public void moveTo(String copyId) {
        this.copyId = copyId;
    }

    public void cancelByLibrary(Instant now) {
        close(CirculationState.CANCELED, now);
        this.canceledByLibrary = true;
    }

    public void close(CirculationState finalState, Instant now) {
        this.state = finalState;
        this.closedAt = now;
    }
}

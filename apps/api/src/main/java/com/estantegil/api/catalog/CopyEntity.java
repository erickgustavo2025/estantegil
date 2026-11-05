package com.estantegil.api.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "copies")
public class CopyEntity {
    @Id
    private String id;

    @Column(name = "book_id")
    private String bookId;

    @Enumerated(EnumType.STRING)
    @Column(name = "condition")
    private Condition condition;

    protected CopyEntity() {}

    public CopyEntity(String id, String bookId, Condition condition) {
        this.id = id;
        this.bookId = bookId;
        this.condition = condition;
    }

    public String getId() {
        return id;
    }

    public String getBookId() {
        return bookId;
    }

    public Condition getCondition() {
        return condition;
    }

    public void setCondition(Condition condition) {
        this.condition = condition;
    }
}

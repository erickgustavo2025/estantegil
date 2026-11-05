package com.estantegil.api.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "books")
public class BookEntity {
    @Id
    private String id;

    private String title;
    private String author;
    private String category;
    private String description;

    @Column(name = "publication_year")
    private int year;

    private int pages;
    private String cover;
    private String recommendation;

    protected BookEntity() {}

    public BookEntity(
            String id,
            String title,
            String author,
            String category,
            String description,
            int year,
            int pages,
            String cover,
            String recommendation) {
        this.id = id;
        this.title = title;
        this.author = author;
        this.category = category;
        this.description = description;
        this.year = year;
        this.pages = pages;
        this.cover = cover;
        this.recommendation = recommendation;
    }

    public String getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getAuthor() {
        return author;
    }

    public String getCategory() {
        return category;
    }

    public String getDescription() {
        return description;
    }

    public int getYear() {
        return year;
    }

    public int getPages() {
        return pages;
    }

    public String getCover() {
        return cover;
    }

    public String getRecommendation() {
        return recommendation;
    }
}

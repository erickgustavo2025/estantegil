package com.estantegil.api.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "persons")
public class PersonEntity {
    @Id
    private UUID id;

    @Enumerated(EnumType.STRING)
    private Role role;

    @Column(name = "full_name")
    private String fullName;

    private String detail;
    private String initials;
    private String registration;

    @Column(name = "birth_date")
    private LocalDate birthDate;

    protected PersonEntity() {}

    public static PersonEntity student(
            UUID id, String fullName, String detail, String initials, String registration, LocalDate birthDate) {
        PersonEntity p = new PersonEntity();
        p.id = id;
        p.role = Role.STUDENT;
        p.fullName = fullName;
        p.detail = detail;
        p.initials = initials;
        p.registration = registration;
        p.birthDate = birthDate;
        return p;
    }

    public static PersonEntity staff(UUID id, Role role, String fullName, String detail, String initials) {
        if (!role.isStaff()) throw new IllegalArgumentException("Use student() para alunos.");
        PersonEntity p = new PersonEntity();
        p.id = id;
        p.role = role;
        p.fullName = fullName;
        p.detail = detail;
        p.initials = initials;
        return p;
    }

    public UUID getId() {
        return id;
    }

    public Role getRole() {
        return role;
    }

    public String getFullName() {
        return fullName;
    }

    public String getDetail() {
        return detail;
    }

    public String getInitials() {
        return initials;
    }
}

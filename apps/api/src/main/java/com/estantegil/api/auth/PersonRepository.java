package com.estantegil.api.auth;

import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PersonRepository extends JpaRepository<PersonEntity, UUID> {
    Optional<PersonEntity> findByRegistrationAndBirthDate(String registration, LocalDate birthDate);

    boolean existsByRole(Role role);

    long countByRoleAndActiveTrue(Role role);

    long countByRole(Role role);

    java.util.List<PersonEntity> findByRoleInOrderByFullName(java.util.Collection<Role> roles);

    java.util.List<PersonEntity> findAllByRegistrationIn(java.util.Collection<String> registrations);

    @Query("""
            select p from PersonEntity p
            where p.role = com.estantegil.api.auth.Role.STUDENT
              and (lower(p.fullName) like :term or p.registration like :term)
            order by p.fullName
            """)
    java.util.List<PersonEntity> searchStudents(
            @Param("term") String term, org.springframework.data.domain.Pageable page);

    /** Trava a linha da pessoa para serializar reservas do mesmo aluno. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PersonEntity p where p.id = :id")
    Optional<PersonEntity> lockById(@Param("id") UUID id);
}

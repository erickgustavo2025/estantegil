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

    @Query(value = """
            select p.* from persons p
            where p.role = 'STUDENT'
              and (translate(lower(p.full_name), 'áàãâäéèêëíìîïóòõôöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') like :term
                   or p.registration like :term)
              and (:classroom = '' or p.detail = :classroom)
            order by p.full_name, p.id
            """, nativeQuery = true)
    org.springframework.data.domain.Page<PersonEntity> searchStudents(
            @Param("term") String term, @Param("classroom") String classroom,
            org.springframework.data.domain.Pageable page);

    @Query("select distinct p.detail from PersonEntity p where p.role = com.estantegil.api.auth.Role.STUDENT order by p.detail")
    java.util.List<String> classrooms();

    /** Trava a linha da pessoa para serializar reservas do mesmo aluno. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PersonEntity p where p.id = :id")
    Optional<PersonEntity> lockById(@Param("id") UUID id);
}

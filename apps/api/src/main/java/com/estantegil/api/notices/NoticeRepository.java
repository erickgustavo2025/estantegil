package com.estantegil.api.notices;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NoticeRepository extends JpaRepository<NoticeEntity, UUID> {
    List<NoticeEntity> findTop50ByOrderByCreatedAtDesc();
}

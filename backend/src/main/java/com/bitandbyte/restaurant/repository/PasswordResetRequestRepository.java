package com.bitandbyte.restaurant.repository;

import com.bitandbyte.restaurant.model.PasswordResetRequest;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface PasswordResetRequestRepository extends JpaRepository<PasswordResetRequest, Long> {

    boolean existsByUserId(Long userId);

    @EntityGraph(attributePaths = "user")
    List<PasswordResetRequest> findAllByOrderByRequestedAtAsc();

    @Modifying
    @Query("delete from PasswordResetRequest r where r.user.id = :userId")
    int deleteForUser(Long userId);
}

package com.bitandbyte.restaurant.repository;

import com.bitandbyte.restaurant.model.EmailLinkPurpose;
import com.bitandbyte.restaurant.model.EmailLinkToken;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface EmailLinkTokenRepository extends JpaRepository<EmailLinkToken, Long> {

    Optional<EmailLinkToken> findByTokenHashAndPurpose(String tokenHash, EmailLinkPurpose purpose);

    long countByUserIdAndPurposeAndCreatedAtAfter(Long userId, EmailLinkPurpose purpose, Instant since);

    /** Returns 1 when the token was still usable. One statement, so two requests cannot both use it. */
    @Modifying
    @Query("update EmailLinkToken t set t.usedAt = :now where t.tokenHash = :tokenHash and t.purpose = :purpose "
            + "and t.usedAt is null and t.expiresAt > :now")
    int markUsed(String tokenHash, EmailLinkPurpose purpose, Instant now);

    @Modifying
    @Query("update EmailLinkToken t set t.usedAt = :now "
            + "where t.user.id = :userId and t.purpose = :purpose and t.usedAt is null")
    int markAllUsed(Long userId, EmailLinkPurpose purpose, Instant now);

    @Modifying
    @Query("delete from EmailLinkToken t where t.user.id = :userId and t.expiresAt < :before")
    int deleteExpired(Long userId, Instant before);
}

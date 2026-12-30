package com.bitandbyte.restaurant.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A kitchen account waiting for an admin to approve its password reset. Deleted once decided. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "password_reset_requests")
public class PasswordResetRequest extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "requested_at", nullable = false, updatable = false)
    private Instant requestedAt;
}

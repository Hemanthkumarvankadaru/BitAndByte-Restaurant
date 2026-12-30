package com.bitandbyte.restaurant.config;

import com.bitandbyte.restaurant.model.EmailLinkPurpose;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * One-time links sent by email, bound from {@code bitandbyte.email-link.*}.
 *
 * @param passwordResetTtl how long a "forgot password" link works
 * @param verifyEmailTtl   how long an email verification link works
 * @param maxPerHour       links of one kind sent to one account per hour, so nobody can flood an inbox
 */
@Validated
@ConfigurationProperties(prefix = "bitandbyte.email-link")
public record EmailLinkProperties(
        @NotNull Duration passwordResetTtl,
        @NotNull Duration verifyEmailTtl,
        @Min(1) int maxPerHour) {

    public Duration ttl(EmailLinkPurpose purpose) {
        return switch (purpose) {
            case PASSWORD_RESET -> passwordResetTtl;
            case VERIFY_EMAIL -> verifyEmailTtl;
        };
    }
}

package com.bitandbyte.restaurant.config;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Customer emails, bound from {@code bitandbyte.email.*}. The SMTP server itself is set under
 * {@code spring.mail.*}.
 *
 * @param from        sender address. Comes from {@code MAIL_FROM}, or {@code MAIL_USERNAME} when that
 *                    is not set. Blank switches all emails off.
 * @param fromName    sender name shown in the inbox
 * @param frontendUrl address of the website, used for links in emails
 * @param maxAttempts how often one email is tried before giving up
 * @param retryDelay  wait before the second attempt; it grows with each further attempt
 */
@Validated
@ConfigurationProperties(prefix = "bitandbyte.email")
public record EmailProperties(
        String from,
        @NotBlank String fromName,
        @NotBlank String frontendUrl,
        @Min(1) int maxAttempts,
        @NotNull Duration retryDelay) {

    public boolean isEnabled() {
        return from != null && !from.isBlank();
    }

    /** Full address of a page on the website. {@code path} starts with a slash. */
    public String websiteUrl(String path) {
        return frontendUrl.replaceAll("/+$", "") + path;
    }
}

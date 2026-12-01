package com.bitandbyte.restaurant.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * The admin account created on first start, bound from {@code bitandbyte.admin.*}.
 * The password comes from {@code BITANDBYTE_ADMIN_PASSWORD} and defaults to "admin" for local dev only.
 */
@Validated
@ConfigurationProperties(prefix = "bitandbyte.admin")
public record AdminProperties(
        @NotBlank String username,
        @NotBlank String password,
        @NotBlank String email,
        @NotBlank String phone,
        @NotBlank String fullName) {

    public static final String INSECURE_DEFAULT_PASSWORD = "admin";

    public boolean usesDefaultPassword() {
        return INSECURE_DEFAULT_PASSWORD.equals(password);
    }
}

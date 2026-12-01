package com.bitandbyte.restaurant.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * The kitchen staff account created on first start, bound from {@code bitandbyte.kitchen.*}.
 * The password comes from {@code BITANDBYTE_KITCHEN_PASSWORD} and defaults to "kitchen" for local dev only.
 * The phone number comes from {@code BITANDBYTE_KITCHEN_PHONE}.
 */
@Validated
@ConfigurationProperties(prefix = "bitandbyte.kitchen")
public record KitchenProperties(
        @NotBlank String username,
        @NotBlank String password,
        @NotBlank String email,
        @NotBlank String phone,
        @NotBlank String fullName) {

    public static final String INSECURE_DEFAULT_PASSWORD = "kitchen";

    public boolean usesDefaultPassword() {
        return INSECURE_DEFAULT_PASSWORD.equals(password);
    }
}

package com.bitandbyte.restaurant.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Razorpay test/live API credentials. All three are required when the app is not running
 * in dev mode with payments disabled.
 *
 * <p>Set through environment variables or {@code backend/.env}:
 * {@code RAZORPAY_KEY_ID}, {@code RAZORPAY_KEY_SECRET}, {@code RAZORPAY_WEBHOOK_SECRET}.
 */
@ConfigurationProperties(prefix = "bitandbyte.razorpay")
public record RazorpayProperties(
        String keyId,
        String keySecret,
        String webhookSecret,
        /** How many minutes a PENDING order waits before being auto-cancelled. */
        int paymentTimeoutMinutes) {

    public RazorpayProperties {
        if (paymentTimeoutMinutes <= 0) {
            paymentTimeoutMinutes = 30;
        }
    }

    public boolean isConfigured() {
        return keyId != null && !keyId.isBlank()
                && keySecret != null && !keySecret.isBlank();
    }
}

package com.bitandbyte.restaurant.dto.payment;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;

/**
 * The three values returned by Razorpay Checkout after a successful payment.
 */
public record VerifyPaymentRequest(
        @Schema(example = "order_LkWlP7qwXyZ123") @NotBlank String razorpayOrderId,
        @Schema(example = "pay_LkWlP7qwXyZ456") @NotBlank String razorpayPaymentId,
        @Schema(example = "abc123def456...") @NotBlank String razorpaySignature) {
}

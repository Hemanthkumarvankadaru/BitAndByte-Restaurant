package com.bitandbyte.restaurant.dto.payment;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

/**
 * Request to create a Razorpay order for a PENDING order.
 */
public record CreateRazorpayOrderRequest(
        @Schema(description = "The order id from the BitAndByte order", example = "42")
        @NotNull Long orderId) {
}

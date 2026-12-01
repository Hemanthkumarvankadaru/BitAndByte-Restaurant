package com.bitandbyte.restaurant.dto.payment;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Returned after creating a Razorpay order, for the frontend to open the Checkout widget.
 */
public record RazorpayOrderResponse(
        @Schema(example = "order_LkWlP7qwXyZ123") String razorpayOrderId,
        @Schema(example = "rzp_test_abc123") String razorpayKeyId,
        @Schema(example = "62790") long amountInPaise,
        @Schema(example = "INR") String currency,
        @Schema(example = "BB-20261114-7KQ2M") String receipt) {
}

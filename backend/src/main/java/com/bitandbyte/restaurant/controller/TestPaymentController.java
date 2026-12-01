package com.bitandbyte.restaurant.controller;

import com.bitandbyte.restaurant.dto.ApiResponse;
import com.bitandbyte.restaurant.dto.order.OrderResponse;
import com.bitandbyte.restaurant.model.OrderStatus;
import com.bitandbyte.restaurant.service.TestPaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Temporary: simulates a payment result without Razorpay (plan decision 29).
 * Only exists in the {@code dev} profile (gap G42). Every other profile answers 404.
 */
@Profile("dev")
@Tag(name = "Test Payments", description = "Simulate payment outcomes for end-to-end testing (temporary)")
@RestController
@RequestMapping("/api/payments/test")
public class TestPaymentController {

    private final TestPaymentService testPayments;

    public TestPaymentController(TestPaymentService testPayments) {
        this.testPayments = testPayments;
    }

    @Operation(summary = "Simulate a payment result (CONFIRM or CANCEL) for one of your PENDING orders")
    @PostMapping("/{orderId}/simulate")
    public ApiResponse<OrderResponse> simulate(@PathVariable Long orderId, @RequestParam String action) {
        OrderResponse order = testPayments.simulate(orderId, action);
        return ApiResponse.ok(order, order.status() == OrderStatus.CONFIRMED
                ? "Payment simulated, order confirmed and sent to the kitchen"
                : "Payment cancelled, order has been cancelled");
    }
}

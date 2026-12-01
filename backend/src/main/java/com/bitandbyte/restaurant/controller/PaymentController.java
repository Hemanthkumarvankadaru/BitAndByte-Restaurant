package com.bitandbyte.restaurant.controller;

import com.bitandbyte.restaurant.dto.ApiResponse;
import com.bitandbyte.restaurant.dto.order.OrderResponse;
import com.bitandbyte.restaurant.dto.payment.CreateRazorpayOrderRequest;
import com.bitandbyte.restaurant.dto.payment.RazorpayOrderResponse;
import com.bitandbyte.restaurant.dto.payment.VerifyPaymentRequest;
import com.bitandbyte.restaurant.service.PaymentService;
import com.bitandbyte.restaurant.service.RazorpayService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Endpoints for Razorpay payments: creating orders, verifying signatures, and webhook callbacks.
@Tag(name = "Payments")
@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private static final Logger log = LoggerFactory.getLogger(PaymentController.class);

    private final PaymentService paymentService;
    private final RazorpayService razorpayService;

    public PaymentController(PaymentService paymentService, RazorpayService razorpayService) {
        this.paymentService = paymentService;
        this.razorpayService = razorpayService;
    }

    @Operation(summary = "Create a Razorpay order for a PENDING order")
    @PostMapping("/razorpay/order")
    public ResponseEntity<ApiResponse<RazorpayOrderResponse>> createOrder(
            @Valid @RequestBody CreateRazorpayOrderRequest request) {
        RazorpayOrderResponse response = paymentService.createRazorpayOrder(request);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @Operation(summary = "Verify the Razorpay Checkout payment signature")
    @PostMapping("/razorpay/verify")
    public ResponseEntity<ApiResponse<OrderResponse>> verifyPayment(
            @Valid @RequestBody VerifyPaymentRequest request) {
        OrderResponse response = paymentService.verifyPayment(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Payment verified successfully"));
    }

    // Razorpay webhook: called directly by Razorpay servers without user JWT.
    // Signature in X-Razorpay-Signature header verifies the request authenticity.
    @Operation(summary = "Razorpay webhook (server-to-server, signature-verified)")
    @PostMapping("/razorpay/webhook")
    public ResponseEntity<Void> webhook(
            @RequestBody String rawBody,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {

        if (signature == null || signature.isBlank()) {
            log.warn("Webhook called without X-Razorpay-Signature header");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        if (!razorpayService.verifyWebhookSignature(rawBody, signature)) {
            log.warn("Webhook signature verification failed");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        paymentService.handleWebhook(rawBody);
        return ResponseEntity.ok().build();
    }
}

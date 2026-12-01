package com.bitandbyte.restaurant.service;

import com.bitandbyte.restaurant.dto.order.OrderResponse;
import com.bitandbyte.restaurant.dto.payment.CreateRazorpayOrderRequest;
import com.bitandbyte.restaurant.dto.payment.RazorpayOrderResponse;
import com.bitandbyte.restaurant.dto.payment.VerifyPaymentRequest;
import com.bitandbyte.restaurant.exception.ApiException;
import com.bitandbyte.restaurant.exception.ResourceNotFoundException;
import com.bitandbyte.restaurant.model.CustomerOrder;
import com.bitandbyte.restaurant.model.OrderStatus;
import com.bitandbyte.restaurant.model.Payment;
import com.bitandbyte.restaurant.model.PaymentMethod;
import com.bitandbyte.restaurant.model.PaymentStatus;
import com.bitandbyte.restaurant.repository.CustomerOrderRepository;
import com.bitandbyte.restaurant.repository.PaymentRepository;
import com.bitandbyte.restaurant.security.CurrentUser;
import com.bitandbyte.restaurant.service.OrderStatusPolicy.Actor;
import java.time.Clock;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Manages Razorpay order creation, payment verification, and webhooks.
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final CustomerOrderRepository orders;
    private final PaymentRepository payments;
    private final RazorpayService razorpay;
    private final OrderLifecycle lifecycle;
    private final CurrentUser currentUser;
    private final Clock clock;

    public PaymentService(CustomerOrderRepository orders, PaymentRepository payments,
                          RazorpayService razorpay, OrderLifecycle lifecycle,
                          CurrentUser currentUser, Clock clock) {
        this.orders = orders;
        this.payments = payments;
        this.razorpay = razorpay;
        this.lifecycle = lifecycle;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    // Create a Razorpay order for an order waiting for payment.
    // If the customer already has a pending payment row (e.g. refreshed page), reuse it.
    @Transactional
    public RazorpayOrderResponse createRazorpayOrder(CreateRazorpayOrderRequest request) {
        CustomerOrder order = findCustomerOrder(request.orderId());

        if (order.getStatus() != OrderStatus.PENDING) {
            throw ApiException.conflict("ORDER_NOT_PENDING",
                    "This order is no longer waiting for payment");
        }
        if (order.getPaymentMethod() != PaymentMethod.RAZORPAY) {
            throw ApiException.badRequest("NOT_RAZORPAY_ORDER",
                    "This is a Cash on Delivery order and does not need online payment");
        }

        // Check if a payment row with a Razorpay order id already exists (idempotent)
        Payment existingPayment = payments.findByOrderIdOrderByIdAsc(order.getId()).stream()
                .filter(p -> p.getRazorpayOrderId() != null && p.getStatus() == PaymentStatus.PENDING)
                .findFirst()
                .orElse(null);

        if (existingPayment != null) {
            return toResponse(existingPayment, order);
        }

        // Create a new Razorpay order
        String razorpayOrderId = razorpay.createOrder(order.getGrandTotal(), order.getOrderNumber());

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setMethod(PaymentMethod.RAZORPAY);
        payment.setStatus(PaymentStatus.PENDING);
        payment.setAmount(order.getGrandTotal());
        payment.setRazorpayOrderId(razorpayOrderId);
        payments.save(payment);

        return toResponse(payment, order);
    }

    // Verify the checkout signature. If valid, mark payment SUCCESS and order CONFIRMED.
    @Transactional
    public OrderResponse verifyPayment(VerifyPaymentRequest request) {
        Payment payment = payments.findByRazorpayOrderId(request.razorpayOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment",
                        "razorpayOrderId=" + request.razorpayOrderId()));

        CustomerOrder order = payment.getOrder();
        // Ownership check
        if (!order.getUser().getId().equals(currentUser.id())) {
            throw new ResourceNotFoundException("Payment", "razorpayOrderId=" + request.razorpayOrderId());
        }

        // If already paid, return current order details (idempotent)
        if (payment.getStatus() == PaymentStatus.SUCCESS) {
            return lifecycle.toResponse(order, Actor.CUSTOMER);
        }
        if (payment.getStatus() != PaymentStatus.PENDING) {
            throw ApiException.conflict("PAYMENT_NOT_PENDING",
                    "This payment can no longer be verified");
        }

        boolean valid = razorpay.verifyPaymentSignature(
                request.razorpayOrderId(), request.razorpayPaymentId(), request.razorpaySignature());

        if (!valid) {
            log.warn("Invalid payment signature for Razorpay order {}", request.razorpayOrderId());
            throw ApiException.badRequest("INVALID_SIGNATURE",
                    "Payment verification failed. The signature is invalid.");
        }

        payment.setRazorpayPaymentId(request.razorpayPaymentId());
        payment.setRazorpaySignature(request.razorpaySignature());
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setPaidAt(clock.instant());

        // Update order status to CONFIRMED
        if (order.getStatus() == OrderStatus.PENDING) {
            lifecycle.transition(order, OrderStatus.CONFIRMED, Actor.SYSTEM, null);
        }

        orders.flush();
        return lifecycle.toResponse(order, Actor.CUSTOMER);
    }

    // Process Razorpay webhook events (payment.captured, payment.failed)
    @Transactional
    public void handleWebhook(String rawBody) {
        JSONObject event = new JSONObject(rawBody);
        String eventType = event.optString("event", "");

        if ("payment.captured".equals(eventType)) {
            handlePaymentCaptured(event);
        } else if ("payment.failed".equals(eventType)) {
            handlePaymentFailed(event);
        } else {
            log.debug("Ignoring Razorpay webhook event: {}", eventType);
        }
    }

    private void handlePaymentCaptured(JSONObject event) {
        JSONObject payload = event.getJSONObject("payload").getJSONObject("payment").getJSONObject("entity");
        String razorpayOrderId = payload.getString("order_id");
        String razorpayPaymentId = payload.getString("id");

        // Idempotent: if we already processed this payment id, skip
        if (payments.findByRazorpayPaymentId(razorpayPaymentId).isPresent()) {
            log.debug("Webhook: payment {} already recorded, skipping", razorpayPaymentId);
            return;
        }

        Payment payment = payments.findByRazorpayOrderId(razorpayOrderId).orElse(null);
        if (payment == null) {
            log.warn("Webhook: no payment found for Razorpay order {}", razorpayOrderId);
            return;
        }
        if (payment.getStatus() != PaymentStatus.PENDING) {
            log.debug("Webhook: payment for order {} is already {}", razorpayOrderId, payment.getStatus());
            return;
        }

        payment.setRazorpayPaymentId(razorpayPaymentId);
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setPaidAt(clock.instant());

        CustomerOrder order = payment.getOrder();
        if (order.getStatus() == OrderStatus.PENDING) {
            lifecycle.transition(order, OrderStatus.CONFIRMED, Actor.SYSTEM, null);
        }

        log.info("Webhook: payment {} captured, order {} confirmed", razorpayPaymentId, order.getOrderNumber());
    }

    private void handlePaymentFailed(JSONObject event) {
        JSONObject payload = event.getJSONObject("payload").getJSONObject("payment").getJSONObject("entity");
        String razorpayOrderId = payload.getString("order_id");
        String razorpayPaymentId = payload.getString("id");

        Payment payment = payments.findByRazorpayOrderId(razorpayOrderId).orElse(null);
        if (payment == null || payment.getStatus() != PaymentStatus.PENDING) {
            return;
        }

        payment.setRazorpayPaymentId(razorpayPaymentId);
        payment.setStatus(PaymentStatus.FAILED);

        log.info("Webhook: payment {} failed for order {}", razorpayPaymentId,
                payment.getOrder().getOrderNumber());
    }

    private CustomerOrder findCustomerOrder(Long orderId) {
        return orders.findByIdAndUserId(orderId, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
    }

    private RazorpayOrderResponse toResponse(Payment payment, CustomerOrder order) {
        return new RazorpayOrderResponse(
                payment.getRazorpayOrderId(),
                razorpay.keyId(),
                order.getGrandTotal().movePointRight(2).longValueExact(),
                "INR",
                order.getOrderNumber());
    }
}

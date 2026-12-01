package com.bitandbyte.restaurant.service;

import com.bitandbyte.restaurant.dto.order.OrderResponse;
import com.bitandbyte.restaurant.model.CustomerOrder;
import com.bitandbyte.restaurant.model.MenuItem;
import com.bitandbyte.restaurant.model.OrderItem;
import com.bitandbyte.restaurant.model.OrderStatus;
import com.bitandbyte.restaurant.model.Payment;
import com.bitandbyte.restaurant.model.PaymentMethod;
import com.bitandbyte.restaurant.model.PaymentStatus;
import com.bitandbyte.restaurant.repository.PaymentRepository;
import com.bitandbyte.restaurant.service.OrderStatusPolicy.Actor;
import java.time.Clock;
import java.time.Instant;
import org.springframework.stereotype.Component;

// Handles order status transitions and their side effects:
// - CANCELLED: restores menu stock, marks pending payments as FAILED, and paid payments as REFUND_PENDING
// - DELIVERED: marks COD payments as SUCCESS and records delivered timestamp
@Component
public class OrderLifecycle {

    private final PaymentRepository payments;
    private final Clock clock;

    public OrderLifecycle(PaymentRepository payments, Clock clock) {
        this.payments = payments;
        this.clock = clock;
    }

    /**
     * @param reason only used for CANCELLED. A default is filled in when blank.
     * @throws com.bitandbyte.restaurant.exception.ApiException 409 if the policy forbids the change
     */
    public void transition(CustomerOrder order, OrderStatus target, Actor actor, String reason) {
        OrderStatusPolicy.check(order.getStatus(), target, actor);
        Instant now = clock.instant();
        if (target == OrderStatus.CANCELLED) {
            cancel(order, actor, reason, now);
        } else if (target == OrderStatus.DELIVERED) {
            deliver(order, now);
        }
        order.setStatus(target);
    }

    /** Full detail for this viewer. The admin view also shows who placed the order. */
    public OrderResponse toResponse(CustomerOrder order, Actor viewer) {
        return OrderResponse.from(order, payments.findByOrderIdOrderByIdAsc(order.getId()),
                OrderStatusPolicy.nextStatuses(order.getStatus(), viewer), viewer == Actor.ADMIN);
    }

    private void cancel(CustomerOrder order, Actor actor, String reason, Instant now) {
        order.setCancelledAt(now);
        order.setCancelReason(reason == null || reason.isBlank() ? defaultReason(actor) : reason.trim());
        for (OrderItem line : order.getItems()) {
            MenuItem item = line.getMenuItem();
            item.setStockQuantity(item.getStockQuantity() + line.getQuantity());
        }
        // If order was cancelled, fail pending payments or flag successful payments for refund
        for (Payment payment : payments.findByOrderIdOrderByIdAsc(order.getId())) {
            if (payment.getStatus() == PaymentStatus.PENDING) {
                payment.setStatus(PaymentStatus.FAILED);
            } else if (payment.getStatus() == PaymentStatus.SUCCESS && payment.getMethod() == PaymentMethod.RAZORPAY) {
                payment.setStatus(PaymentStatus.REFUND_PENDING);
            }
        }
    }

    private void deliver(CustomerOrder order, Instant now) {
        order.setDeliveredAt(now);
        for (Payment payment : payments.findByOrderIdOrderByIdAsc(order.getId())) {
            if (payment.getMethod() == PaymentMethod.COD && payment.getStatus() == PaymentStatus.PENDING) {
                payment.setStatus(PaymentStatus.SUCCESS);
                payment.setPaidAt(now);
            }
        }
    }

    private static String defaultReason(Actor actor) {
        return switch (actor) {
            case CUSTOMER -> "Cancelled by customer";
            case ADMIN -> "Cancelled by the restaurant";
            case KITCHEN -> "Cancelled by kitchen";
            case SYSTEM -> "Cancelled automatically";
        };
    }
}

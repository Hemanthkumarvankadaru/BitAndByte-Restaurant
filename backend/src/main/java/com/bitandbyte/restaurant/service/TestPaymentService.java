package com.bitandbyte.restaurant.service;

import com.bitandbyte.restaurant.dto.order.OrderResponse;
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
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Temporary: simulates a payment result for one of the caller's PENDING orders, so the full
 * order flow can be tried without Razorpay keys (plan decision 29). Only exists in the {@code dev}
 * profile (gap G42).
 *
 * <ul>
 *   <li>CONFIRM: a SUCCESS payment row is saved and the order moves to CONFIRMED.</li>
 *   <li>CANCEL: the order moves to CANCELLED and its stock goes back to the menu.</li>
 * </ul>
 *
 * Both steps happen in one transaction, so a failure leaves neither a payment nor a status change.
 */
@Profile("dev")
@Service
public class TestPaymentService {

    private static final Logger log = LoggerFactory.getLogger(TestPaymentService.class);

    private final CustomerOrderRepository orders;
    private final PaymentRepository payments;
    private final OrderLifecycle lifecycle;
    private final CurrentUser currentUser;
    private final Clock clock;

    public TestPaymentService(CustomerOrderRepository orders, PaymentRepository payments,
                              OrderLifecycle lifecycle, CurrentUser currentUser, Clock clock) {
        this.orders = orders;
        this.payments = payments;
        this.lifecycle = lifecycle;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    @Transactional
    public OrderResponse simulate(Long orderId, String action) {
        CustomerOrder order = orders.findByIdAndUserId(orderId, currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        if (order.getStatus() != OrderStatus.PENDING) {
            throw ApiException.conflict("ORDER_NOT_PENDING",
                    "This order is no longer waiting for payment (current status: " + order.getStatus() + ")");
        }

        switch (action == null ? "" : action.toUpperCase(Locale.ROOT)) {
            case "CONFIRM" -> {
                Payment payment = new Payment();
                payment.setOrder(order);
                payment.setMethod(PaymentMethod.RAZORPAY);
                payment.setStatus(PaymentStatus.SUCCESS);
                payment.setAmount(order.getGrandTotal());
                payment.setRazorpayOrderId("test_" + order.getOrderNumber());
                payment.setRazorpayPaymentId("test_pay_" + order.getOrderNumber());
                payment.setPaidAt(clock.instant());
                payments.save(payment);
                lifecycle.transition(order, OrderStatus.CONFIRMED, Actor.SYSTEM, null);
                log.info("TEST: order {} confirmed by simulated payment", order.getOrderNumber());
            }
            case "CANCEL" -> {
                lifecycle.transition(order, OrderStatus.CANCELLED, Actor.SYSTEM,
                        "Payment cancelled (test simulation)");
                log.info("TEST: order {} cancelled by simulated payment", order.getOrderNumber());
            }
            default -> throw ApiException.badRequest("INVALID_ACTION",
                    "Action must be CONFIRM or CANCEL, got: " + action);
        }
        orders.flush();
        return lifecycle.toResponse(order, Actor.CUSTOMER);
    }
}

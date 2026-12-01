package com.bitandbyte.restaurant.service;

import com.bitandbyte.restaurant.config.RazorpayProperties;
import com.bitandbyte.restaurant.model.CustomerOrder;
import com.bitandbyte.restaurant.model.OrderStatus;
import com.bitandbyte.restaurant.model.PaymentMethod;
import com.bitandbyte.restaurant.repository.CustomerOrderRepository;
import com.bitandbyte.restaurant.service.OrderStatusPolicy.Actor;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

// Background job: automatically cancels unpaid Razorpay orders older than 30 minutes
// and puts reserved stock back into inventory. Runs every 5 minutes.
@Component
public class PendingOrderCanceller {

    private static final Logger log = LoggerFactory.getLogger(PendingOrderCanceller.class);

    private final CustomerOrderRepository orders;
    private final OrderLifecycle lifecycle;
    private final RazorpayProperties properties;
    private final Clock clock;

    public PendingOrderCanceller(CustomerOrderRepository orders, OrderLifecycle lifecycle,
                                  RazorpayProperties properties, Clock clock) {
        this.orders = orders;
        this.lifecycle = lifecycle;
        this.properties = properties;
        this.clock = clock;
    }

    @Scheduled(fixedRate = 5 * 60 * 1000, initialDelay = 60 * 1000)
    @Transactional
    public void cancelExpiredOrders() {
        Instant cutoff = clock.instant().minus(properties.paymentTimeoutMinutes(), ChronoUnit.MINUTES);
        List<CustomerOrder> expired = orders.findExpiredPendingOrders(
                OrderStatus.PENDING, PaymentMethod.RAZORPAY, cutoff);

        if (expired.isEmpty()) {
            return;
        }

        log.info("Cancelling {} expired PENDING order(s) older than {} minutes",
                expired.size(), properties.paymentTimeoutMinutes());

        for (CustomerOrder order : expired) {
            try {
                lifecycle.transition(order, OrderStatus.CANCELLED, Actor.SYSTEM,
                        "Payment not received within " + properties.paymentTimeoutMinutes() + " minutes");
                log.info("Auto-cancelled order {}", order.getOrderNumber());
            } catch (Exception e) {
                log.error("Failed to auto-cancel order {}: {}", order.getOrderNumber(), e.getMessage());
            }
        }

        orders.flush();
    }
}

package com.bitandbyte.restaurant.service;

import com.bitandbyte.restaurant.dto.order.OrderResponse;
import com.bitandbyte.restaurant.exception.ResourceNotFoundException;
import com.bitandbyte.restaurant.model.CustomerOrder;
import com.bitandbyte.restaurant.model.OrderStatus;
import com.bitandbyte.restaurant.repository.CustomerOrderRepository;
import com.bitandbyte.restaurant.service.OrderStatusPolicy.Actor;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Kitchen display: the tickets the kitchen is working on, and moving them along.
 *
 * <p>Everything runs in a transaction. {@code open-in-view} is off, so loading an order's items
 * or saving a status change outside one fails with {@code LazyInitializationException} or is lost.
 * The kitchen may only move CONFIRMED to PREPARING and PREPARING to OUT_FOR_DELIVERY; that is
 * enforced by {@link OrderStatusPolicy} through {@link OrderLifecycle#transition}.
 */
@Service
public class KitchenService {

    private static final List<OrderStatus> ACTIVE = List.of(OrderStatus.CONFIRMED, OrderStatus.PREPARING);

    private final CustomerOrderRepository orders;
    private final OrderLifecycle lifecycle;

    public KitchenService(CustomerOrderRepository orders, OrderLifecycle lifecycle) {
        this.orders = orders;
        this.lifecycle = lifecycle;
    }

    /** CONFIRMED and PREPARING orders, oldest first. */
    @Transactional(readOnly = true)
    public List<OrderResponse> activeTickets() {
        return orders.findByStatusInOrderByOrderedAtAsc(ACTIVE).stream()
                .map(order -> lifecycle.toResponse(order, Actor.KITCHEN))
                .toList();
    }

    /** @throws com.bitandbyte.restaurant.exception.ApiException 409 if the kitchen may not make this move */
    @Transactional
    public OrderResponse updateStatus(Long orderId, OrderStatus target, String reason) {
        CustomerOrder order = orders.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        lifecycle.transition(order, target, Actor.KITCHEN, reason);
        orders.flush();
        return lifecycle.toResponse(order, Actor.KITCHEN);
    }
}

package com.bitandbyte.restaurant.email;

import com.bitandbyte.restaurant.model.OrderStatus;

/** Published by {@code OrderLifecycle} when an order reaches a new status. */
public record OrderStatusChangedEvent(Long orderId, OrderStatus status) {
}

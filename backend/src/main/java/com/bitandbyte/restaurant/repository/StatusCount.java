package com.bitandbyte.restaurant.repository;

import com.bitandbyte.restaurant.model.OrderStatus;

/** Query result: number of orders in a status. */
public record StatusCount(OrderStatus status, Long count) {
}
